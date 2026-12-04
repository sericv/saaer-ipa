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

  enum CodingKeys: String, CodingKey {
    case id, title, dueDate, dueTime, dueLabel, priority, status, completed,
         isOverdue, isParent, canCompleteInline, subtasksTotal, subtasksCompleted
  }

  init(
    id: String,
    title: String,
    dueDate: String?,
    dueTime: String?,
    dueLabel: String?,
    priority: String,
    status: String,
    completed: Bool,
    isOverdue: Bool,
    isParent: Bool,
    canCompleteInline: Bool,
    subtasksTotal: Int,
    subtasksCompleted: Int
  ) {
    self.id = id
    self.title = title
    self.dueDate = dueDate
    self.dueTime = dueTime
    self.dueLabel = dueLabel
    self.priority = priority
    self.status = status
    self.completed = completed
    self.isOverdue = isOverdue
    self.isParent = isParent
    self.canCompleteInline = canCompleteInline
    self.subtasksTotal = subtasksTotal
    self.subtasksCompleted = subtasksCompleted
  }

  init(from decoder: Decoder) throws {
    let c = try decoder.container(keyedBy: CodingKeys.self)
    id = (try? c.decode(String.self, forKey: .id)) ?? UUID().uuidString
    title = (try? c.decode(String.self, forKey: .title)) ?? ""
    dueDate = try? c.decodeIfPresent(String.self, forKey: .dueDate)
    dueTime = try? c.decodeIfPresent(String.self, forKey: .dueTime)
    dueLabel = try? c.decodeIfPresent(String.self, forKey: .dueLabel)
    priority = (try? c.decode(String.self, forKey: .priority)) ?? "medium"
    status = (try? c.decode(String.self, forKey: .status)) ?? "pending"
    completed = (try? c.decode(Bool.self, forKey: .completed)) ?? false
    isOverdue = (try? c.decode(Bool.self, forKey: .isOverdue)) ?? false
    isParent = (try? c.decode(Bool.self, forKey: .isParent)) ?? false
    canCompleteInline = (try? c.decode(Bool.self, forKey: .canCompleteInline)) ?? true
    subtasksTotal = (try? c.decode(Int.self, forKey: .subtasksTotal)) ?? 0
    subtasksCompleted = (try? c.decode(Int.self, forKey: .subtasksCompleted)) ?? 0
  }
}

struct WidgetNoteItem: Codable, Hashable {
  let id: String
  let title: String
  let snippet: String
  let category: String
  let colorId: String

  enum CodingKeys: String, CodingKey {
    case id, title, snippet, category, colorId
  }

  init(id: String, title: String, snippet: String, category: String, colorId: String) {
    self.id = id
    self.title = title
    self.snippet = snippet
    self.category = category
    self.colorId = colorId
  }

  init(from decoder: Decoder) throws {
    let c = try decoder.container(keyedBy: CodingKeys.self)
    id = (try? c.decode(String.self, forKey: .id)) ?? ""
    title = (try? c.decode(String.self, forKey: .title)) ?? ""
    snippet = (try? c.decode(String.self, forKey: .snippet)) ?? ""
    category = (try? c.decode(String.self, forKey: .category)) ?? ""
    colorId = (try? c.decode(String.self, forKey: .colorId)) ?? "classic"
  }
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

  enum CodingKeys: String, CodingKey {
    case version, isSignedIn, language, isRTL, theme, dataMode, showPinnedNote, privacyMode,
         remainingCount, completedCount, totalCount, completionRate, tasks,
         highPriorityTasks, pinnedNote, updatedAt
  }

  init(
    version: Int,
    isSignedIn: Bool,
    language: String,
    isRTL: Bool,
    theme: String,
    dataMode: String,
    showPinnedNote: Bool,
    privacyMode: Bool,
    remainingCount: Int,
    completedCount: Int,
    totalCount: Int,
    completionRate: Int,
    tasks: [WidgetTaskItem],
    highPriorityTasks: [WidgetTaskItem],
    pinnedNote: WidgetNoteItem?,
    updatedAt: String
  ) {
    self.version = version
    self.isSignedIn = isSignedIn
    self.language = language
    self.isRTL = isRTL
    self.theme = theme
    self.dataMode = dataMode
    self.showPinnedNote = showPinnedNote
    self.privacyMode = privacyMode
    self.remainingCount = remainingCount
    self.completedCount = completedCount
    self.totalCount = totalCount
    self.completionRate = completionRate
    self.tasks = tasks
    self.highPriorityTasks = highPriorityTasks
    self.pinnedNote = pinnedNote
    self.updatedAt = updatedAt
  }

  init(from decoder: Decoder) throws {
    let c = try decoder.container(keyedBy: CodingKeys.self)
    version = (try? c.decode(Int.self, forKey: .version)) ?? 1
    isSignedIn = (try? c.decode(Bool.self, forKey: .isSignedIn)) ?? false
    language = (try? c.decode(String.self, forKey: .language)) ?? "ar"
    isRTL = (try? c.decode(Bool.self, forKey: .isRTL)) ?? true
    theme = (try? c.decode(String.self, forKey: .theme)) ?? "classic"
    dataMode = (try? c.decode(String.self, forKey: .dataMode)) ?? "today"
    showPinnedNote = (try? c.decode(Bool.self, forKey: .showPinnedNote)) ?? true
    privacyMode = (try? c.decode(Bool.self, forKey: .privacyMode)) ?? false
    remainingCount = (try? c.decode(Int.self, forKey: .remainingCount)) ?? 0
    completedCount = (try? c.decode(Int.self, forKey: .completedCount)) ?? 0
    totalCount = (try? c.decode(Int.self, forKey: .totalCount)) ?? 0
    completionRate = (try? c.decode(Int.self, forKey: .completionRate)) ?? 0
    tasks = (try? c.decode([WidgetTaskItem].self, forKey: .tasks)) ?? []
    highPriorityTasks = (try? c.decode([WidgetTaskItem].self, forKey: .highPriorityTasks)) ?? []
    pinnedNote = try? c.decodeIfPresent(WidgetNoteItem.self, forKey: .pinnedNote)
    updatedAt = (try? c.decode(String.self, forKey: .updatedAt)) ?? ""
  }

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
  static let snapshotFileName = "sair_widget_snapshot.json"
  static let pendingCompletionsKey = "sair_widget_pending_completions"

  private static func decodeSnapshot(from data: Data) -> WidgetSnapshot? {
    return try? JSONDecoder().decode(WidgetSnapshot.self, from: data)
  }

  static func loadSnapshot() -> WidgetSnapshot {
    var fileSnapshot: WidgetSnapshot?
    if let containerUrl = FileManager.default.containerURL(
      forSecurityApplicationGroupIdentifier: appGroupId
    ) {
      let fileUrl = containerUrl.appendingPathComponent(snapshotFileName)
      if let data = try? Data(contentsOf: fileUrl) {
        fileSnapshot = decodeSnapshot(from: data)
      }
    }

    var defaultsSnapshot: WidgetSnapshot?
    if let defaults = UserDefaults(suiteName: appGroupId),
       let json = defaults.string(forKey: snapshotKey),
       let data = json.data(using: .utf8) {
      defaultsSnapshot = decodeSnapshot(from: data)
    }

    switch (fileSnapshot, defaultsSnapshot) {
    case let (f?, d?):
      return f.updatedAt >= d.updatedAt ? f : d
    case let (f?, nil):
      return f
    case let (nil, d?):
      return d
    default:
      return .empty
    }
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
      if let containerUrl = FileManager.default.containerURL(
        forSecurityApplicationGroupIdentifier: appGroupId
      ) {
        let fileUrl = containerUrl.appendingPathComponent(snapshotFileName)
        try? encoded.write(to: fileUrl, options: [.atomic])
      }
    }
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
