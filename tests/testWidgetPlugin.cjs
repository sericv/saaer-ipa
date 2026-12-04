const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const xcode = require('xcode');
const { applyWidgetTargetToXcodeProject } = require('../plugins/withSairWidgets.js');
const { assertSingleWidgetExtensionEmbed } = require('./assertWidgetPbxproj.cjs');

const samplePbx = path.join(
  process.cwd(),
  'node_modules/@react-native-async-storage/async-storage/ios/RNCAsyncStorage.xcodeproj/project.pbxproj'
);
const tmpPbx = path.join(os.tmpdir(), `sair-widget-test-${Date.now()}.pbxproj`);
fs.copyFileSync(samplePbx, tmpPbx);

try {
  const proj = xcode.project(tmpPbx);
  proj.parseSync();

  applyWidgetTargetToXcodeProject(proj, { version: '1.0.0', ios: { buildNumber: '1' } });
  // Verify idempotency when applied a second time
  applyWidgetTargetToXcodeProject(proj, { version: '1.0.0', ios: { buildNumber: '1' } });

  const written = proj.writeSync();
  fs.writeFileSync(tmpPbx, written);

  const reparsed = xcode.project(tmpPbx);
  reparsed.parseSync();

  const { widgetUuid, widgetProductRef } = assertSingleWidgetExtensionEmbed(reparsed);
  const sourcesObj = reparsed.pbxSourcesBuildPhaseObj(widgetUuid);
  const resourcesObj = reparsed.pbxResourcesBuildPhaseObj(widgetUuid);
  const frameworksObj = reparsed.pbxFrameworksBuildPhaseObj(widgetUuid);

  assert.equal(sourcesObj.files.length, 5, 'Expected 5 Swift source files');
  assert.equal(resourcesObj.files.length, 1, 'Expected 1 PrivacyInfo resource');
  assert.equal(frameworksObj.files.length, 2, 'Expected WidgetKit + SwiftUI frameworks');
  assert.ok(written.includes('WidgetKit.framework'));
  assert.ok(written.includes('SwiftUI.framework'));
  assert.ok(written.includes('Embed Foundation Extensions'));
  assert.ok(written.includes('xyz.saeer.ios.widgets'));

  // Verify reconciliation repairs pre-existing duplicate copy phases & dependencies
  const mainTarget = reparsed.getFirstTarget();
  reparsed.addTargetDependency(mainTarget.uuid, [widgetUuid]);
  const extraPhase = reparsed.addBuildPhase(
    [],
    'PBXCopyFilesBuildPhase',
    'Copy Files',
    mainTarget.uuid,
    'app_extension'
  );
  const buildFileSection = reparsed.pbxBuildFileSection();
  const dupBfUuid = reparsed.generateUuid();
  buildFileSection[dupBfUuid] = {
    isa: 'PBXBuildFile',
    fileRef: widgetProductRef,
    fileRef_comment: 'SairWidgetsExtension.appex',
  };
  extraPhase.buildPhase.files.push({
    value: dupBfUuid,
    comment: 'SairWidgetsExtension.appex in Copy Files',
  });

  applyWidgetTargetToXcodeProject(reparsed, { version: '1.0.0', ios: { buildNumber: '1' } });
  assertSingleWidgetExtensionEmbed(reparsed);

  console.log('ALL WIDGET PLUGIN XCODE TESTS PASSED');
} finally {
  if (fs.existsSync(tmpPbx)) fs.unlinkSync(tmpPbx);
}
