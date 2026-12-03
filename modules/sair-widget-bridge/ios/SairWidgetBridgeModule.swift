import ExpoModulesCore
import WidgetKit

public class SairWidgetBridgeModule: Module {
  private static let snapshotKey = "sair_widget_snapshot"
  private static let pendingCompletionsKey = "sair_widget_pending_completions"

  public func definition() -> ModuleDefinition {
    Name("SairWidgetBridge")

    AsyncFunction("setSharedSnapshot") { (appGroupId: String, jsonString: String) -> Bool in
      guard let defaults = UserDefaults(suiteName: appGroupId) else {
        return false
      }
      defaults.set(jsonString, forKey: Self.snapshotKey)
      defaults.synchronize()
      if #available(iOS 14.0, *) {
        WidgetCenter.shared.reloadAllTimelines()
      }
      return true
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
      defaults.synchronize()
      return true
    }

    AsyncFunction("reloadAllTimelines") { () -> Bool in
      if #available(iOS 14.0, *) {
        WidgetCenter.shared.reloadAllTimelines()
        return true
      }
      return false
    }
  }
}
