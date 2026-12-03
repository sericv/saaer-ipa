import Foundation
import SwiftUI

struct WidgetTaskItem: Codable, Identifiable, Hashable {
  let id: String
  let title: String
  let dueDate: String?
  let dueTime: String?
  let dueLabel: String?
  let priority: String
  let status: String
  var completed: Bool
  let isOverdue: Bool
  let isParent: Bool
  let canCompleteInline: Bool
  let subtasksTotal: Int
  let subtasksCompleted: Int
}

struct WidgetNoteItem: Codable, Hashable {
  let id: String
  let title: String
  let snippet: String
  let category: String
  let colorId: String
}

struct WidgetSnapshot: Codable {
  let version: Int
  let isSignedIn: Bool
  let language: String
  let isRTL: Bool
  let theme: String
  let dataMode: String
  let showPinnedNote: Bool
  let privacyMode: Bool
  let remainingCount: Int
  let completedCount: Int
  let totalCount: Int
  let completionRate: Int
  let tasks: [WidgetTaskItem]
  let highPriorityTasks: [WidgetTaskItem]
  let pinnedNote: WidgetNoteItem?
  let updatedAt: String

  static let empty = WidgetSnapshot(
    version: 1,
    isSignedIn: false,
    language: "ar",
    isRTL: true,
    theme: "classic",
    dataMode: "today",
    showPinnedNote: true,
    privacyMode: false,
    remainingCount: 0,
    completedCount: 0,
    totalCount: 0,
    completionRate: 0,
    tasks: [],
    highPriorityTasks: [],
    pinnedNote: nil,
    updatedAt: ""
  )
}

enum SairSharedStore {
  static let appGroupId = "group.xyz.saeer.ios.widgets"
  static let snapshotKey = "sair_widget_snapshot"
  static let pendingCompletionsKey = "sair_widget_pending_completions"

  static func loadSnapshot() -> WidgetSnapshot {
    guard
      let defaults = UserDefaults(suiteName: appGroupId),
      let json = defaults.string(forKey: snapshotKey),
      let data = json.data(using: .utf8),
      let decoded = try? JSONDecoder().decode(WidgetSnapshot.self, from: data)
    else {
      return .empty
    }
    return decoded
  }

  static func markTaskCompletedLocally(taskId: String) {
    guard let defaults = UserDefaults(suiteName: appGroupId) else { return }

    var pending = defaults.stringArray(forKey: pendingCompletionsKey) ?? []
    if !pending.contains(taskId) {
      pending.append(taskId)
      defaults.set(pending, forKey: pendingCompletionsKey)
    }

    let current = loadSnapshot()
    let updatedTasks = current.tasks.map { item -> WidgetTaskItem in
      if item.id == taskId && item.canCompleteInline {
        return WidgetTaskItem(
          id: item.id,
          title: item.title,
          dueDate: item.dueDate,
          dueTime: item.dueTime,
          dueLabel: item.dueLabel,
          priority: item.priority,
          status: "completed",
          completed: true,
          isOverdue: false,
          isParent: item.isParent,
          canCompleteInline: item.canCompleteInline,
          subtasksTotal: item.subtasksTotal,
          subtasksCompleted: item.subtasksCompleted
        )
      }
      return item
    }

    let updatedHigh = current.highPriorityTasks.map { item -> WidgetTaskItem in
      if item.id == taskId && item.canCompleteInline {
        return WidgetTaskItem(
          id: item.id,
          title: item.title,
          dueDate: item.dueDate,
          dueTime: item.dueTime,
          dueLabel: item.dueLabel,
          priority: item.priority,
          status: "completed",
          completed: true,
          isOverdue: false,
          isParent: item.isParent,
          canCompleteInline: item.canCompleteInline,
          subtasksTotal: item.subtasksTotal,
          subtasksCompleted: item.subtasksCompleted
        )
      }
      return item
    }

    let nextCompleted = current.completedCount + 1
    let nextRemaining = max(0, current.remainingCount - 1)
    let nextTotal = max(current.totalCount, nextCompleted + nextRemaining)
    let nextRate = nextTotal > 0 ? Int(round(Double(nextCompleted) / Double(nextTotal) * 100.0)) : 0

    let updated = WidgetSnapshot(
      version: current.version,
      isSignedIn: current.isSignedIn,
      language: current.language,
      isRTL: current.isRTL,
      theme: current.theme,
      dataMode: current.dataMode,
      showPinnedNote: current.showPinnedNote,
      privacyMode: current.privacyMode,
      remainingCount: nextRemaining,
      completedCount: nextCompleted,
      totalCount: nextTotal,
      completionRate: nextRate,
      tasks: updatedTasks,
      highPriorityTasks: updatedHigh,
      pinnedNote: current.pinnedNote,
      updatedAt: ISO8601DateFormatter().string(from: Date())
    )

    if let encoded = try? JSONEncoder().encode(updated),
       let jsonStr = String(data: encoded, encoding: .utf8) {
      defaults.set(jsonStr, forKey: snapshotKey)
    }
    defaults.synchronize()
  }
}

struct SairWidgetPalette {
  let canvas: Color
  let card: Color
  let textPrimary: Color
  let textSecondary: Color
  let accent: Color
  let accentSoft: Color
  let sage: Color
  let danger: Color
  let border: Color

  static func resolve(theme: String, systemScheme: ColorScheme) -> SairWidgetPalette {
    let effectiveTheme: String
    if theme == "auto" {
      effectiveTheme = systemScheme == .dark ? "dark" : "classic"
    } else {
      effectiveTheme = theme
    }

    switch effectiveTheme {
    case "dark":
      return SairWidgetPalette(
        canvas: Color(red: 18/255, green: 18/255, blue: 20/255),
        card: Color(red: 30/255, green: 30/255, blue: 34/255),
        textPrimary: Color(red: 250/255, green: 250/255, blue: 250/255),
        textSecondary: Color(red: 161/255, green: 161/255, blue: 170/255),
        accent: Color(red: 224/255, green: 122/255, blue: 95/255),
        accentSoft: Color(red: 45/255, green: 30/255, blue: 24/255),
        sage: Color(red: 82/255, green: 183/255, blue: 136/255),
        danger: Color(red: 239/255, green: 100/255, blue: 97/255),
        border: Color(red: 44/255, green: 44/255, blue: 48/255)
      )
    case "light":
      return SairWidgetPalette(
        canvas: Color(red: 247/255, green: 248/255, blue: 250/255),
        card: Color.white,
        textPrimary: Color(red: 15/255, green: 23/255, blue: 42/255),
        textSecondary: Color(red: 71/255, green: 85/255, blue: 105/255),
        accent: Color(red: 163/255, green: 104/255, blue: 78/255),
        accentSoft: Color(red: 245/255, green: 236/255, blue: 232/255),
        sage: Color(red: 46/255, green: 125/255, blue: 91/255),
        danger: Color(red: 220/255, green: 38/255, blue: 38/255),
        border: Color(red: 226/255, green: 232/255, blue: 240/255)
      )
    default: // classic
      return SairWidgetPalette(
        canvas: Color(red: 250/255, green: 248/255, blue: 245/255),
        card: Color.white,
        textPrimary: Color(red: 35/255, green: 30/255, blue: 26/255),
        textSecondary: Color(red: 124/255, green: 107/255, blue: 88/255),
        accent: Color(red: 163/255, green: 104/255, blue: 78/255),
        accentSoft: Color(red: 244/255, green: 236/255, blue: 231/255),
        sage: Color(red: 110/255, green: 130/255, blue: 112/255),
        danger: Color(red: 194/255, green: 84/255, blue: 68/255),
        border: Color(red: 238/255, green: 230/255, blue: 220/255)
      )
    }
  }
}

struct SairText {
  let isArabic: Bool

  var brandName: String { isArabic ? "سير" : "SAIR" }
  var myTasksToday: String { isArabic ? "مهامي اليوم" : "My Tasks Today" }
  var upcomingTitle: String { isArabic ? "المهام القادمة" : "Upcoming" }
  var highPriorityTitle: String { isArabic ? "أولوية عالية" : "High Priority" }
  var pinnedNoteTitle: String { isArabic ? "ملاحظة مثبتة" : "Pinned Note" }
  var summaryTitle: String { isArabic ? "ملخص اليوم" : "Today's Summary" }
  var remainingLabel: String { isArabic ? "متبقية" : "remaining" }
  var completedLabel: String { isArabic ? "مكتملة" : "done" }
  var noPendingTasks: String { isArabic ? "يومك صافٍ من المهام" : "All caught up today" }
  var signInPrompt: String { isArabic ? "افتح سير لتسجيل الدخول" : "Open SAIR to sign in" }
  var privateHidden: String { isArabic ? "محتوى مخفي للخصوصية" : "Hidden for privacy" }

  func inlineRemaining(_ count: Int) -> String {
    if count == 0 {
      return isArabic ? "أنجزت مهامك اليوم" : "All tasks done today"
    }
    return isArabic ? "لديك \(count) مهام اليوم" : "\(count) tasks remaining"
  }
}
