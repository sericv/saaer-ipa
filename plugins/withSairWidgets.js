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

function findTargetByName(xcodeProject, name) {
  const section = xcodeProject.pbxNativeTargetSection();
  for (const [uuid, target] of Object.entries(section)) {
    if (uuid.endsWith('_comment') || !target || typeof target !== 'object') continue;
    const clean = String(target.name || '').replace(/^"|"$/g, '');
    if (clean === name) {
      return { uuid, target };
    }
  }
  return null;
}

function applyWidgetTargetToXcodeProject(xcodeProject, config) {
  if (findTargetByName(xcodeProject, WIDGET_TARGET_NAME)) {
    return xcodeProject;
  }

  const mainTarget = xcodeProject.getFirstTarget();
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

  // 5. Embed .appex into main app target referencing target's exact productReference
  if (mainTarget) {
    xcodeProject.addTargetDependency(mainTarget.uuid, [target.uuid]);

    const embedPhase = xcodeProject.addBuildPhase(
      [],
      'PBXCopyFilesBuildPhase',
      'Embed Foundation Extensions',
      mainTarget.uuid,
      'app_extension'
    );

    if (embedPhase && embedPhase.buildPhase) {
      embedPhase.buildPhase.dstSubfolderSpec = 13;
      embedPhase.buildPhase.dstPath = '""';

      const productRef = target.pbxNativeTarget.productReference;
      const buildFileUuid = xcodeProject.generateUuid();
      const buildFileSection = xcodeProject.pbxBuildFileSection();

      buildFileSection[buildFileUuid] = {
        isa: 'PBXBuildFile',
        fileRef: productRef,
        fileRef_comment: `${WIDGET_TARGET_NAME}.appex`,
        settings: { ATTRIBUTES: ['RemoveHeadersOnCopy'] },
      };
      buildFileSection[`${buildFileUuid}_comment`] =
        `${WIDGET_TARGET_NAME}.appex in Embed Foundation Extensions`;

      embedPhase.buildPhase.files.push({
        value: buildFileUuid,
        comment: `${WIDGET_TARGET_NAME}.appex in Embed Foundation Extensions`,
      });
    }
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
