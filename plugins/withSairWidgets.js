const fs = require('fs');
const path = require('path');
const {
  withDangerousMod,
  withEntitlementsPlist,
  withXcodeProject,
  createRunOncePlugin,
} = require('expo/config-plugins');

const WIDGET_TARGET_NAME = 'SairWidgetsExtension';
const WIDGET_BUNDLE_ID = 'xyz.saeer.ios.widgets';
const APP_GROUP_ID = 'group.xyz.saeer.ios.widgets';
const WIDGET_DIR_NAME = 'SairWidgets';

const SWIFT_FILES = [
  'WidgetModels.swift',
  'CompleteTaskIntent.swift',
  'SairHomeWidget.swift',
  'SairLockWidget.swift',
  'SairWidgetsBundle.swift',
];

const RESOURCE_FILES = ['PrivacyInfo.xcprivacy'];

function withAppGroupEntitlement(config) {
  return withEntitlementsPlist(config, (mod) => {
    const existing = mod.modResults['com.apple.security.application-groups'];
    const groups = Array.isArray(existing) ? existing : [];
    if (!groups.includes(APP_GROUP_ID)) {
      groups.push(APP_GROUP_ID);
    }
    mod.modResults['com.apple.security.application-groups'] = groups;
    return mod;
  });
}

function withWidgetExtensionFiles(config) {
  return withDangerousMod(config, [
    'ios',
    async (mod) => {
      const projectRoot = mod.modRequest.projectRoot;
      const platformRoot = mod.modRequest.platformProjectRoot;
      const srcDir = path.join(projectRoot, 'targets', WIDGET_DIR_NAME);
      const destDir = path.join(platformRoot, WIDGET_DIR_NAME);

      if (!fs.existsSync(srcDir)) {
        throw new Error(`[withSairWidgets] Missing widget template directory: ${srcDir}`);
      }

      fs.mkdirSync(destDir, { recursive: true });
      const files = fs.readdirSync(srcDir);
      for (const file of files) {
        const srcPath = path.join(srcDir, file);
        const destPath = path.join(destDir, file);
        if (fs.statSync(srcPath).isFile()) {
          fs.copyFileSync(srcPath, destPath);
        }
      }
      return mod;
    },
  ]);
}

function stripQuotes(value) {
  return String(value || '').replace(/^"|"$/g, '');
}

function findTargetByName(xcodeProject, name) {
  const section = xcodeProject.pbxNativeTargetSection();
  for (const [uuid, target] of Object.entries(section)) {
    if (uuid.endsWith('_comment') || !target || typeof target !== 'object') continue;
    if (stripQuotes(target.name) === name) {
      return { uuid, target };
    }
  }
  return null;
}

/**
 * Ensures the main app target has at most one target dependency and one
 * Embed Foundation Extensions PBXCopyFilesBuildPhase copying
 * `SairWidgetsExtension.appex`. Reconciles what `node-xcode`'s `addTarget`
 * already generates (`Copy Files` + `addTargetDependency`) instead of creating
 * a duplicate copy phase.
 */
function reconcileWidgetEmbedAndDependency(
  xcodeProject,
  mainTargetUuid,
  widgetTargetUuid,
  widgetNativeTarget
) {
  if (!mainTargetUuid || !widgetTargetUuid || !widgetNativeTarget) {
    return;
  }

  const objects = xcodeProject.hash.project.objects;
  const nativeTargets = xcodeProject.pbxNativeTargetSection();
  const mainNativeTarget = nativeTargets[mainTargetUuid];
  if (!mainNativeTarget) {
    return;
  }

  // 1. Ensure single PBXTargetDependency + PBXContainerItemProxy for widget target
  if (!objects.PBXTargetDependency) {
    objects.PBXTargetDependency = {};
  }
  if (!objects.PBXContainerItemProxy) {
    objects.PBXContainerItemProxy = {};
  }
  const depSection = objects.PBXTargetDependency;
  const proxySection = objects.PBXContainerItemProxy;

  if (!Array.isArray(mainNativeTarget.dependencies)) {
    mainNativeTarget.dependencies = [];
  }

  const widgetDepEntries = mainNativeTarget.dependencies.filter((entry) => {
    const dep = entry && depSection[entry.value];
    return dep && stripQuotes(dep.target) === stripQuotes(widgetTargetUuid);
  });

  if (widgetDepEntries.length === 0) {
    xcodeProject.addTargetDependency(mainTargetUuid, [widgetTargetUuid]);
  } else if (widgetDepEntries.length > 1) {
    const keptDepUuid = widgetDepEntries[0].value;
    const dupDepUuids = new Set(widgetDepEntries.slice(1).map((e) => e.value));
    mainNativeTarget.dependencies = mainNativeTarget.dependencies.filter(
      (entry) => !entry || !dupDepUuids.has(entry.value)
    );

    const keptProxyUuid = depSection[keptDepUuid]?.targetProxy;
    for (const dupUuid of dupDepUuids) {
      const proxyUuid = depSection[dupUuid]?.targetProxy;
      delete depSection[dupUuid];
      delete depSection[`${dupUuid}_comment`];
      if (proxyUuid && proxyUuid !== keptProxyUuid) {
        const stillReferenced = Object.entries(depSection).some(
          ([k, v]) => !k.endsWith('_comment') && v && v.targetProxy === proxyUuid
        );
        if (!stillReferenced) {
          delete proxySection[proxyUuid];
          delete proxySection[`${proxyUuid}_comment`];
        }
      }
    }
  }

  // 2. Ensure single PBXCopyFilesBuildPhase ("Embed Foundation Extensions") and single .appex entry
  const appexName = `${WIDGET_TARGET_NAME}.appex`;
  const productRef = stripQuotes(widgetNativeTarget.productReference);
  if (!objects.PBXCopyFilesBuildPhase) {
    objects.PBXCopyFilesBuildPhase = {};
  }
  const copySection = objects.PBXCopyFilesBuildPhase;
  const buildFileSection = xcodeProject.pbxBuildFileSection();

  if (!Array.isArray(mainNativeTarget.buildPhases)) {
    mainNativeTarget.buildPhases = [];
  }

  const isWidgetBuildFile = (bfUuid) => {
    const bf = buildFileSection[bfUuid];
    if (!bf) return false;
    return (
      (productRef && stripQuotes(bf.fileRef) === productRef) ||
      stripQuotes(bf.fileRef_comment) === appexName
    );
  };

  const matchingPhaseRefs = mainNativeTarget.buildPhases.filter((ref) => {
    const phase = ref && copySection[ref.value];
    if (!phase || typeof phase !== 'object') return false;
    const files = Array.isArray(phase.files) ? phase.files : [];
    const hasWidgetFile = files.some((f) => f && isWidgetBuildFile(f.value));
    const isNamedEmbed =
      stripQuotes(phase.name) === 'Embed Foundation Extensions' &&
      Number(phase.dstSubfolderSpec) === 13;
    return hasWidgetFile || isNamedEmbed;
  });

  const appendWidgetBuildFile = (phase) => {
    const buildFileUuid = xcodeProject.generateUuid();
    buildFileSection[buildFileUuid] = {
      isa: 'PBXBuildFile',
      fileRef: productRef,
      fileRef_comment: appexName,
      settings: { ATTRIBUTES: ['RemoveHeadersOnCopy'] },
    };
    buildFileSection[`${buildFileUuid}_comment`] = `${appexName} in Embed Foundation Extensions`;
    phase.files.push({
      value: buildFileUuid,
      comment: `${appexName} in Embed Foundation Extensions`,
    });
  };

  if (matchingPhaseRefs.length === 0) {
    const embedPhase = xcodeProject.addBuildPhase(
      [],
      'PBXCopyFilesBuildPhase',
      'Embed Foundation Extensions',
      mainTargetUuid,
      'app_extension'
    );

    if (embedPhase && embedPhase.buildPhase) {
      embedPhase.buildPhase.dstSubfolderSpec = 13;
      embedPhase.buildPhase.dstPath = '""';
      appendWidgetBuildFile(embedPhase.buildPhase);
    }
    return;
  }

  const keptPhaseRef =
    matchingPhaseRefs.find(
      (ref) => stripQuotes(copySection[ref.value]?.name) === 'Embed Foundation Extensions'
    ) || matchingPhaseRefs[0];

  const keptPhase = copySection[keptPhaseRef.value];
  keptPhase.name = '"Embed Foundation Extensions"';
  keptPhase.dstSubfolderSpec = 13;
  keptPhase.dstPath = '""';
  keptPhaseRef.comment = 'Embed Foundation Extensions';
  copySection[`${keptPhaseRef.value}_comment`] = 'Embed Foundation Extensions';

  if (!Array.isArray(keptPhase.files)) {
    keptPhase.files = [];
  }

  const keptWidgetFiles = keptPhase.files.filter((f) => f && isWidgetBuildFile(f.value));
  if (keptWidgetFiles.length === 0) {
    appendWidgetBuildFile(keptPhase);
  } else {
    const primaryFileEntry = keptWidgetFiles[0];
    const primaryBf = buildFileSection[primaryFileEntry.value];
    if (primaryBf) {
      primaryBf.fileRef = productRef;
      primaryBf.fileRef_comment = appexName;
      primaryBf.settings = { ATTRIBUTES: ['RemoveHeadersOnCopy'] };
    }
    buildFileSection[`${primaryFileEntry.value}_comment`] =
      `${appexName} in Embed Foundation Extensions`;
    primaryFileEntry.comment = `${appexName} in Embed Foundation Extensions`;

    const dupBfUuids = new Set(keptWidgetFiles.slice(1).map((f) => f.value));
    if (dupBfUuids.size > 0) {
      keptPhase.files = keptPhase.files.filter((f) => !f || !dupBfUuids.has(f.value));
      for (const dupUuid of dupBfUuids) {
        delete buildFileSection[dupUuid];
        delete buildFileSection[`${dupUuid}_comment`];
      }
    }
  }

  // Remove any duplicate copy phases / redundant .appex entries
  const removedPhaseUuids = new Set();
  for (const phaseRef of matchingPhaseRefs) {
    if (phaseRef === keptPhaseRef) continue;
    const phase = copySection[phaseRef.value];
    if (!phase || !Array.isArray(phase.files)) continue;

    const remainingFiles = [];
    for (const fileEntry of phase.files) {
      if (fileEntry && isWidgetBuildFile(fileEntry.value)) {
        delete buildFileSection[fileEntry.value];
        delete buildFileSection[`${fileEntry.value}_comment`];
      } else {
        remainingFiles.push(fileEntry);
      }
    }
    phase.files = remainingFiles;

    if (phase.files.length === 0) {
      removedPhaseUuids.add(phaseRef.value);
      delete copySection[phaseRef.value];
      delete copySection[`${phaseRef.value}_comment`];
    }
  }

  if (removedPhaseUuids.size > 0) {
    mainNativeTarget.buildPhases = mainNativeTarget.buildPhases.filter(
      (ref) => !ref || !removedPhaseUuids.has(ref.value)
    );
  }
}

function applyWidgetTargetToXcodeProject(xcodeProject, config) {
  const mainTarget = xcodeProject.getFirstTarget();
  const existing = findTargetByName(xcodeProject, WIDGET_TARGET_NAME);
  if (existing) {
    reconcileWidgetEmbedAndDependency(
      xcodeProject,
      mainTarget?.uuid,
      existing.uuid,
      existing.target
    );
    return xcodeProject;
  }

  const version = config.version || '1.0.0';
  const buildNumber = config.ios?.buildNumber || '1';

  // 1. Create widget extension target
  const target = xcodeProject.addTarget(
    WIDGET_TARGET_NAME,
    'app_extension',
    WIDGET_DIR_NAME,
    WIDGET_BUNDLE_ID
  );

  // 2. Create PBXGroup for widget metadata & resource files; Swift files will be added via addSourceFile
  const pbxGroup = xcodeProject.addPbxGroup(
    ['Info.plist', 'SairWidgets.entitlements', ...RESOURCE_FILES],
    WIDGET_DIR_NAME,
    WIDGET_DIR_NAME
  );

  const rootGroupKey = xcodeProject.getFirstProject().firstProject.mainGroup;
  xcodeProject.addToPbxGroup(pbxGroup.uuid, rootGroupKey);

  // 3. Create build phases on widget target
  xcodeProject.addBuildPhase([], 'PBXSourcesBuildPhase', 'Sources', target.uuid);
  const resourcesPhase = xcodeProject.addBuildPhase(
    [],
    'PBXResourcesBuildPhase',
    'Resources',
    target.uuid
  );
  xcodeProject.addBuildPhase([], 'PBXFrameworksBuildPhase', 'Frameworks', target.uuid);

  for (const swiftFile of SWIFT_FILES) {
    xcodeProject.addSourceFile(swiftFile, { target: target.uuid }, pbxGroup.uuid);
  }

  const groupObj = xcodeProject.getPBXGroupByKey(pbxGroup.uuid);
  const buildFileSection = xcodeProject.pbxBuildFileSection();
  for (const resFile of RESOURCE_FILES) {
    const child = groupObj?.children?.find(
      (c) => String(c.comment || '').replace(/^"|"$/g, '') === resFile
    );
    if (child && resourcesPhase?.buildPhase) {
      const bfUuid = xcodeProject.generateUuid();
      buildFileSection[bfUuid] = {
        isa: 'PBXBuildFile',
        fileRef: child.value,
        fileRef_comment: resFile,
      };
      buildFileSection[`${bfUuid}_comment`] = `${resFile} in Resources`;
      resourcesPhase.buildPhase.files.push({
        value: bfUuid,
        comment: `${resFile} in Resources`,
      });
    }
  }

  xcodeProject.addFramework('WidgetKit.framework', {
    target: target.uuid,
    link: true,
  });
  xcodeProject.addFramework('SwiftUI.framework', {
    target: target.uuid,
    link: true,
  });

  // 4. Configure build settings on all configurations of the extension target
  const configurations = xcodeProject.pbxXCBuildConfigurationSection();
  const configListUuid = target.pbxNativeTarget.buildConfigurationList;
  const configLists = xcodeProject.pbxXCConfigurationList();
  const targetConfigList = configLists[configListUuid];

  if (targetConfigList && Array.isArray(targetConfigList.buildConfigurations)) {
    for (const ref of targetConfigList.buildConfigurations) {
      const cfg = configurations[ref.value];
      if (cfg && cfg.buildSettings) {
        Object.assign(cfg.buildSettings, {
          CLANG_ENABLE_MODULES: 'YES',
          CODE_SIGN_ENTITLEMENTS: `"${WIDGET_DIR_NAME}/SairWidgets.entitlements"`,
          CODE_SIGN_STYLE: 'Automatic',
          CURRENT_PROJECT_VERSION: `"${buildNumber}"`,
          GENERATE_INFOPLIST_FILE: 'NO',
          INFOPLIST_FILE: `"${WIDGET_DIR_NAME}/Info.plist"`,
          IPHONEOS_DEPLOYMENT_TARGET: '16.4',
          APPLICATION_EXTENSION_API_ONLY: 'YES',
          LD_RUNPATH_SEARCH_PATHS:
            '"$(inherited) @executable_path/Frameworks @executable_path/../../Frameworks"',
          MARKETING_VERSION: `"${version}"`,
          PRODUCT_BUNDLE_IDENTIFIER: `"${WIDGET_BUNDLE_ID}"`,
          PRODUCT_NAME: '"$(TARGET_NAME)"',
          SKIP_INSTALL: 'YES',
          SWIFT_EMIT_LOC_STRINGS: 'YES',
          SWIFT_VERSION: '5.0',
          TARGETED_DEVICE_FAMILY: '"1,2"',
        });
      }
    }
  }

  // 5. Reconcile target dependency and single Embed Foundation Extensions copy phase
  if (mainTarget) {
    reconcileWidgetEmbedAndDependency(
      xcodeProject,
      mainTarget.uuid,
      target.uuid,
      target.pbxNativeTarget
    );
  }

  return xcodeProject;
}

function withWidgetXcodeTarget(config) {
  return withXcodeProject(config, (mod) => {
    applyWidgetTargetToXcodeProject(mod.modResults, config);
    return mod;
  });
}

function withSairWidgets(config) {
  config = withAppGroupEntitlement(config);
  config = withWidgetExtensionFiles(config);
  config = withWidgetXcodeTarget(config);
  return config;
}

const plugin = createRunOncePlugin(withSairWidgets, 'with-sair-widgets', '1.0.0');
plugin.applyWidgetTargetToXcodeProject = applyWidgetTargetToXcodeProject;
module.exports = plugin;
