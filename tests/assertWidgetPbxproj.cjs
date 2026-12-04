const assert = require('node:assert/strict');
const xcode = require('xcode');

function stripQuotes(value) {
  return String(value || '').replace(/^"|"$/g, '');
}

/**
 * Verifies that an Xcode project contains exactly one SairWidgetsExtension
 * target, one target dependency on the main target, and one
 * Embed Foundation Extensions copy phase copying SairWidgetsExtension.appex.
 */
function assertSingleWidgetExtensionEmbed(pbxProject) {
  const nativeTargets = Object.entries(pbxProject.pbxNativeTargetSection()).filter(
    ([k]) => !k.endsWith('_comment')
  );
  const widgetEntries = nativeTargets.filter(
    ([, v]) => stripQuotes(v.name) === 'SairWidgetsExtension'
  );
  assert.equal(
    widgetEntries.length,
    1,
    `Expected exactly 1 SairWidgetsExtension target, found ${widgetEntries.length}`
  );

  const [widgetUuid, widgetTarget] = widgetEntries[0];
  const widgetProductRef = stripQuotes(widgetTarget.productReference);

  const mainTarget = pbxProject.getFirstTarget();
  assert.ok(mainTarget && mainTarget.uuid, 'Expected main target');
  const mainNativeTarget = pbxProject.pbxNativeTargetSection()[mainTarget.uuid];
  const copySection = pbxProject.hash.project.objects.PBXCopyFilesBuildPhase || {};
  const buildFileSection = pbxProject.pbxBuildFileSection();

  const isWidgetBuildFile = (bfUuid) => {
    const bf = buildFileSection[bfUuid];
    if (!bf) return false;
    return (
      (widgetProductRef && stripQuotes(bf.fileRef) === widgetProductRef) ||
      stripQuotes(bf.fileRef_comment) === 'SairWidgetsExtension.appex'
    );
  };

  const mainCopyPhases = (mainNativeTarget.buildPhases || [])
    .map((ref) => ({ uuid: ref.value, phase: copySection[ref.value] }))
    .filter((item) => item.phase);

  const widgetCopyPhases = mainCopyPhases.filter((item) =>
    (item.phase.files || []).some((f) => isWidgetBuildFile(f.value))
  );

  assert.equal(
    widgetCopyPhases.length,
    1,
    `Expected exactly 1 copy phase embedding SairWidgetsExtension.appex, found ${widgetCopyPhases.length}`
  );
  assert.equal(
    stripQuotes(widgetCopyPhases[0].phase.name),
    'Embed Foundation Extensions'
  );
  assert.equal(Number(widgetCopyPhases[0].phase.dstSubfolderSpec), 13);
  assert.equal(widgetCopyPhases[0].phase.dstPath, '""');

  const appexFilesInPhase = (widgetCopyPhases[0].phase.files || []).filter((f) =>
    isWidgetBuildFile(f.value)
  );
  assert.equal(
    appexFilesInPhase.length,
    1,
    `Expected exactly 1 SairWidgetsExtension.appex file entry, found ${appexFilesInPhase.length}`
  );

  const embedBuildFile = buildFileSection[appexFilesInPhase[0].value];
  assert.deepEqual(embedBuildFile.settings?.ATTRIBUTES, ['RemoveHeadersOnCopy']);

  let totalAppexCopyEntries = 0;
  for (const [phaseKey, phaseVal] of Object.entries(copySection)) {
    if (phaseKey.endsWith('_comment') || !phaseVal || !Array.isArray(phaseVal.files)) continue;
    for (const fileEntry of phaseVal.files) {
      if (isWidgetBuildFile(fileEntry.value)) {
        totalAppexCopyEntries += 1;
      }
    }
  }
  assert.equal(
    totalAppexCopyEntries,
    1,
    `Expected 1 total SairWidgetsExtension.appex copy entry across project, found ${totalAppexCopyEntries}`
  );

  const depSection = pbxProject.hash.project.objects.PBXTargetDependency || {};
  const widgetDeps = (mainNativeTarget.dependencies || []).filter((entry) => {
    const dep = depSection[entry.value];
    return dep && stripQuotes(dep.target) === widgetUuid;
  });
  assert.equal(
    widgetDeps.length,
    1,
    `Expected exactly 1 PBXTargetDependency for SairWidgetsExtension, found ${widgetDeps.length}`
  );

  return { widgetUuid, widgetProductRef };
}

if (require.main === module) {
  const pbxPath = process.argv[2];
  if (!pbxPath) {
    console.error('Usage: node tests/assertWidgetPbxproj.cjs <path-to-project.pbxproj>');
    process.exit(1);
  }
  const proj = xcode.project(pbxPath);
  proj.parseSync();
  assertSingleWidgetExtensionEmbed(proj);
  console.log(`VERIFIED SINGLE WIDGET EXTENSION EMBED: ${pbxPath}`);
}

module.exports = { assertSingleWidgetExtensionEmbed };
