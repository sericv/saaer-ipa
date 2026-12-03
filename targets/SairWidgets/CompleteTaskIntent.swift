import Foundation
import WidgetKit

#if canImport(AppIntents)
import AppIntents

@available(iOS 17.0, *)
struct CompleteTaskIntent: AppIntent {
  static var title: LocalizedStringResource = "Complete SAIR Task"
  static var description = IntentDescription("Marks a personal SAIR task as completed and queues sync.")

  @Parameter(title: "Task ID")
  var taskId: String

  init() {
    self.taskId = ""
  }

  init(taskId: String) {
    self.taskId = taskId
  }

  func perform() async throws -> some IntentResult {
    if !taskId.isEmpty {
      SairSharedStore.markTaskCompletedLocally(taskId: taskId)
      WidgetCenter.shared.reloadAllTimelines()
    }
    return .result()
  }
}
#endif
