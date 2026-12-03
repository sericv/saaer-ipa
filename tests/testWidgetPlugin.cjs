const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const xcode = require('xcode');
const { applyWidgetTargetToXcodeProject } = require('../plugins/withSairWidgets.js');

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
  // Verify idempotency
  applyWidgetTargetToXcodeProject(proj, { version: '1.0.0', ios: { buildNumber: '1' } });

  const written = proj.writeSync();
  fs.writeFileSync(tmpPbx, written);

  const reparsed = xcode.project(tmpPbx);
  reparsed.parseSync();

  const nativeTargets = Object.entries(reparsed.pbxNativeTargetSection()).filter(
    ([k]) => !k.endsWith('_comment')
  );
  const widgetEntries = nativeTargets.filter(
    ([, v]) => String(v.name).replace(/^"|"$/g, '') === 'SairWidgetsExtension'
  );
  assert.equal(widgetEntries.length, 1, 'Expected exactly 1 SairWidgetsExtension target');

  const widgetUuid = widgetEntries[0][0];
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

  console.log('ALL WIDGET PLUGIN XCODE TESTS PASSED');
} finally {
  if (fs.existsSync(tmpPbx)) fs.unlinkSync(tmpPbx);
}
