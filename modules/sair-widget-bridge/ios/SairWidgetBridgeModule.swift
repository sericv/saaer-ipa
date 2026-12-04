import ExpoModulesCore
import WidgetKit

public class SairWidgetBridgeModule: Module {
  private static let snapshotKey = "sair_widget_snapshot"
  private static let snapshotFileName = "sair_widget_snapshot.json"
  private static let pendingCompletionsKey = "sair_widget_pending_completions"

  private static func scheduleTimelineReload() {
    if #available(iOS 14.0, *) {
      DispatchQueue.main.async {
        WidgetCenter.shared.reloadAllTimelines()
      }
    }
  }

  private static func persistSnapshot(_ jsonString: String, appGroupId: String) -> [String: Any] {
    guard !appGroupId.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
      return [
        "ok": false,
        "storage": "none",
        "reason": "invalid_app_group",
        "message": "App Group identifier is empty."
      ]
    }

    var wroteDefaults = false
    var wroteFile = false

    if let defaults = UserDefaults(suiteName: appGroupId) {
      defaults.set(jsonString, forKey: Self.snapshotKey)
      wroteDefaults = true
    }

    if let containerUrl = FileManager.default.containerURL(
      forSecurityApplicationGroupIdentifier: appGroupId
    ) {
      let fileUrl = containerUrl.appendingPathComponent(Self.snapshotFileName)
      if let data = jsonString.data(using: .utf8) {
        do {
          try data.write(to: fileUrl, options: [.atomic])
          wroteFile = true
        } catch {
          // Non-fatal if UserDefaults succeeded
        }
      }
    }

    guard wroteDefaults || wroteFile else {
      return [
        "ok": false,
        "storage": "none",
        "reason": "app_group_unavailable",
        "message": "App Group container unavailable for \(appGroupId). Check signing entitlements."
      ]
    }

    scheduleTimelineReload()

    let storageMode: String
    if wroteFile && wroteDefaults {
      storageMode = "app_group_both"
    } else if wroteFile {
      storageMode = "app_group_file"
    } else {
      storageMode = "app_group_defaults"
    }

    return [
      "ok": true,
      "storage": storageMode
    ]
  }

  public func definition() -> ModuleDefinition {
    Name("SairWidgetBridge")

    AsyncFunction("setSharedSnapshot") { (appGroupId: String, jsonString: String) -> Bool in
      let result = Self.persistSnapshot(jsonString, appGroupId: appGroupId)
      return (result["ok"] as? Bool) ?? false
    }

    AsyncFunction("setSharedSnapshotDetailed") { (appGroupId: String, jsonString: String) -> [String: Any] in
      return Self.persistSnapshot(jsonString, appGroupId: appGroupId)
    }

    AsyncFunction("readPendingCompletions") { (appGroupId: String) -> [String] in
      guard let defaults = UserDefaults(suiteName: appGroupId) else {
        return []
      }
      return defaults.stringArray(forKey: Self.pendingCompletionsKey) ?? []
    }

    AsyncFunction("clearPendingCompletions") { (appGroupId: String) -> Bool in
      guard let defaults = UserDefaults(suiteName: appGroupId) else {
        return false
      }
      defaults.removeObject(forKey: Self.pendingCompletionsKey)
      return true
    }

    AsyncFunction("reloadAllTimelines") { () -> Bool in
      Self.scheduleTimelineReload()
      return true
    }
  }
}
