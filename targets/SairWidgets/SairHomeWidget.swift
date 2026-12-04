import SwiftUI
import WidgetKit

struct SairTimelineEntry: TimelineEntry {
  let date: Date
  let snapshot: WidgetSnapshot
}

struct SairTimelineProvider: TimelineProvider {
  func placeholder(in context: Context) -> SairTimelineEntry {
    SairTimelineEntry(date: Date(), snapshot: .empty)
  }

  func getSnapshot(in context: Context, completion: @escaping (SairTimelineEntry) -> Void) {
    completion(SairTimelineEntry(date: Date(), snapshot: SairSharedStore.loadSnapshot()))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<SairTimelineEntry>) -> Void) {
    let snapshot = SairSharedStore.loadSnapshot()
    let now = Date()
    let nextRefresh = Calendar.current.date(byAdding: .minute, value: 30, to: now) ?? now.addingTimeInterval(1800)
    let entry = SairTimelineEntry(date: now, snapshot: snapshot)
    completion(Timeline(entries: [entry], policy: .after(nextRefresh)))
  }
}

struct SairMarkView: View {
  let color: Color
  var size: CGFloat = 18

  var body: some View {
    ZStack {
      Circle()
        .strokeBorder(color, lineWidth: 1.6)
      Text("س")
        .font(.system(size: size * 0.56, weight: .bold, design: .rounded))
        .foregroundColor(color)
    }
    .frame(width: size, height: size)
  }
}

struct TaskCheckIcon: View {
  let task: WidgetTaskItem
  let palette: SairWidgetPalette

  var body: some View {
    if #available(iOS 17.0, *) {
      if task.canCompleteInline && !task.completed {
        Button(intent: CompleteTaskIntent(taskId: task.id)) {
          Image(systemName: "circle")
            .font(.system(size: 16, weight: .medium))
            .foregroundColor(task.priority == "high" ? palette.accent : palette.textSecondary)
        }
        .buttonStyle(.plain)
      } else {
        statusIcon
      }
    } else {
      statusIcon
    }
  }

  private var statusIcon: some View {
    Image(systemName: task.completed ? "checkmark.circle.fill" : "circle")
      .font(.system(size: 16, weight: .medium))
      .foregroundColor(task.completed ? palette.sage : palette.textSecondary)
  }
}

struct SmallHomeWidgetView: View {
  let snapshot: WidgetSnapshot
  let palette: SairWidgetPalette
  let text: SairText

  var body: some View {
    let primaryTask = activeTasks(for: snapshot).first

    VStack(alignment: .leading, spacing: 8) {
      HStack {
        SairMarkView(color: palette.accent, size: 22)
        Text(text.brandName)
          .font(.system(size: 13, weight: .bold, design: .rounded))
          .foregroundColor(palette.textPrimary)
        Spacer()
        Text("\(snapshot.remainingCount)")
          .font(.system(size: 13, weight: .bold, design: .rounded))
          .padding(.horizontal, 8)
          .padding(.vertical, 2)
          .background(palette.accentSoft)
          .foregroundColor(palette.accent)
          .clipShape(Capsule())
      }

      Spacer(minLength: 2)

      if !snapshot.isSignedIn {
        Text(text.signInPrompt)
          .font(.system(size: 13, weight: .medium))
          .foregroundColor(palette.textSecondary)
          .lineLimit(2)
      } else if snapshot.dataMode == "pinned_note", let note = snapshot.pinnedNote {
        Text(note.title)
          .font(.system(size: 13, weight: .semibold))
          .foregroundColor(palette.textPrimary)
          .lineLimit(2)
        if !snapshot.privacyMode && !note.snippet.isEmpty {
          Text(note.snippet)
            .font(.system(size: 11))
            .foregroundColor(palette.textSecondary)
            .lineLimit(2)
        }
      } else if let task = primaryTask {
        VStack(alignment: .leading, spacing: 3) {
          Text(task.title)
            .font(.system(size: 13.5, weight: .semibold))
            .foregroundColor(palette.textPrimary)
            .lineLimit(2)
          if let due = task.dueLabel, !due.isEmpty {
            Text(due)
              .font(.system(size: 11, weight: .medium))
              .foregroundColor(task.isOverdue ? palette.danger : palette.accent)
              .lineLimit(1)
          }
        }
      } else {
        Text(text.noPendingTasks)
          .font(.system(size: 13, weight: .medium))
          .foregroundColor(palette.sage)
          .lineLimit(2)
      }

      Spacer(minLength: 2)

      // Minimalist progress bar
      GeometryReader { geo in
        ZStack(alignment: .leading) {
          Capsule()
            .fill(palette.border)
            .frame(height: 4)
          Capsule()
            .fill(snapshot.completionRate == 100 && snapshot.totalCount > 0 ? palette.sage : palette.accent)
            .frame(width: max(0, geo.size.width * CGFloat(snapshot.completionRate) / 100.0), height: 4)
        }
      }
      .frame(height: 4)
    }
    .modifier(WidgetRootPaddingModifier())
    .widgetURL(primaryURL(snapshot: snapshot, primaryTask: primaryTask))
  }
}

struct MediumHomeWidgetView: View {
  let snapshot: WidgetSnapshot
  let palette: SairWidgetPalette
  let text: SairText

  var body: some View {
    let items = Array(activeTasks(for: snapshot).prefix(3))

    VStack(alignment: .leading, spacing: 8) {
      HStack {
        SairMarkView(color: palette.accent, size: 20)
        Text(headerTitle(for: snapshot, text: text))
          .font(.system(size: 14, weight: .bold, design: .rounded))
          .foregroundColor(palette.textPrimary)
        Spacer()
        if snapshot.isSignedIn {
          Text("\(snapshot.completedCount) \(text.completedLabel) · \(snapshot.remainingCount) \(text.remainingLabel)")
            .font(.system(size: 11, weight: .medium))
            .foregroundColor(palette.textSecondary)
        }
      }

      if !snapshot.isSignedIn {
        Spacer()
        Text(text.signInPrompt)
          .font(.system(size: 13.5, weight: .medium))
          .foregroundColor(palette.textSecondary)
        Spacer()
      } else if snapshot.dataMode == "pinned_note", let note = snapshot.pinnedNote {
        Link(destination: sairDeepLink("note/\(note.id)")) {
          VStack(alignment: .leading, spacing: 5) {
            Text(note.title)
              .font(.system(size: 14, weight: .semibold))
              .foregroundColor(palette.textPrimary)
              .lineLimit(1)
            Text(snapshot.privacyMode ? text.privateHidden : note.snippet)
              .font(.system(size: 12.5))
              .foregroundColor(palette.textSecondary)
              .lineLimit(3)
          }
          .frame(maxWidth: .infinity, alignment: .leading)
          .padding(10)
          .background(palette.card)
          .overlay(RoundedRectangle(cornerRadius: 12).stroke(palette.border, lineWidth: 1))
          .cornerRadius(12)
        }
        Spacer(minLength: 0)
      } else if items.isEmpty {
        Spacer()
        HStack(spacing: 6) {
          Image(systemName: "checkmark.seal.fill")
            .foregroundColor(palette.sage)
          Text(text.noPendingTasks)
            .font(.system(size: 13.5, weight: .medium))
            .foregroundColor(palette.textSecondary)
        }
        Spacer()
      } else {
        VStack(spacing: 6) {
          ForEach(items) { task in
            HStack(spacing: 8) {
              TaskCheckIcon(task: task, palette: palette)
              Link(destination: sairDeepLink("task/\(task.id)")) {
                HStack {
                  Text(task.title)
                    .font(.system(size: 13, weight: .medium))
                    .foregroundColor(task.completed ? palette.textSecondary : palette.textPrimary)
                    .strikethrough(task.completed)
                    .lineLimit(1)
                  Spacer(minLength: 4)
                  if let due = task.dueLabel, !due.isEmpty {
                    Text(due)
                      .font(.system(size: 10.5, weight: .medium))
                      .foregroundColor(task.isOverdue ? palette.danger : palette.textSecondary)
                      .lineLimit(1)
                  }
                }
              }
            }
            .padding(.horizontal, 10)
            .padding(.vertical, 6)
            .background(palette.card)
            .overlay(RoundedRectangle(cornerRadius: 10).stroke(palette.border, lineWidth: 0.8))
            .cornerRadius(10)
          }
        }
      }
    }
    .modifier(WidgetRootPaddingModifier())
    .widgetURL(URL(string: snapshot.dataMode == "pinned_note" ? "sair://notes" : "sair://tasks")!)
  }
}

struct LargeHomeWidgetView: View {
  let snapshot: WidgetSnapshot
  let palette: SairWidgetPalette
  let text: SairText

  var body: some View {
    let items = Array(activeTasks(for: snapshot).prefix(snapshot.showPinnedNote && snapshot.pinnedNote != nil ? 4 : 6))

    VStack(alignment: .leading, spacing: 10) {
      // Header + Completion badge
      HStack {
        VStack(alignment: .leading, spacing: 2) {
          HStack(spacing: 6) {
            SairMarkView(color: palette.accent, size: 20)
            Text(headerTitle(for: snapshot, text: text))
              .font(.system(size: 15, weight: .bold, design: .rounded))
              .foregroundColor(palette.textPrimary)
          }
          if snapshot.isSignedIn {
            Text("\(snapshot.completedCount) \(text.completedLabel) · \(snapshot.remainingCount) \(text.remainingLabel)")
              .font(.system(size: 11.5))
              .foregroundColor(palette.textSecondary)
          }
        }
        Spacer()
        Text("\(snapshot.completionRate)%")
          .font(.system(size: 14, weight: .bold, design: .rounded))
          .padding(.horizontal, 10)
          .padding(.vertical, 5)
          .background(palette.accentSoft)
          .foregroundColor(palette.accent)
          .clipShape(Capsule())
      }

      if !snapshot.isSignedIn {
        Spacer()
        Text(text.signInPrompt)
          .font(.system(size: 14, weight: .medium))
          .foregroundColor(palette.textSecondary)
          .frame(maxWidth: .infinity, alignment: .center)
        Spacer()
      } else {
        if items.isEmpty {
          Spacer()
          HStack {
            Image(systemName: "checkmark.circle.fill")
              .foregroundColor(palette.sage)
            Text(text.noPendingTasks)
              .font(.system(size: 14, weight: .medium))
              .foregroundColor(palette.textSecondary)
          }
          .frame(maxWidth: .infinity)
          Spacer()
        } else {
          VStack(spacing: 6) {
            ForEach(items) { task in
              HStack(spacing: 8) {
                TaskCheckIcon(task: task, palette: palette)
                Link(destination: sairDeepLink("task/\(task.id)")) {
                  HStack {
                    VStack(alignment: .leading, spacing: 1) {
                      Text(task.title)
                        .font(.system(size: 13, weight: .medium))
                        .foregroundColor(task.completed ? palette.textSecondary : palette.textPrimary)
                        .strikethrough(task.completed)
                        .lineLimit(1)
                      if task.isParent && task.subtasksTotal > 0 {
                        Text("\(task.subtasksCompleted)/\(task.subtasksTotal)")
                          .font(.system(size: 10))
                          .foregroundColor(palette.accent)
                      }
                    }
                    Spacer(minLength: 4)
                    if task.priority == "high" && !task.completed {
                      Circle()
                        .fill(palette.accent)
                        .frame(width: 6, height: 6)
                    }
                    if let due = task.dueLabel, !due.isEmpty {
                      Text(due)
                        .font(.system(size: 10.5, weight: .medium))
                        .foregroundColor(task.isOverdue ? palette.danger : palette.textSecondary)
                        .lineLimit(1)
                    }
                  }
                }
              }
              .padding(.horizontal, 10)
              .padding(.vertical, 7)
              .background(palette.card)
              .overlay(RoundedRectangle(cornerRadius: 10).stroke(palette.border, lineWidth: 0.8))
              .cornerRadius(10)
            }
          }
        }

        if snapshot.showPinnedNote, let note = snapshot.pinnedNote {
          Spacer(minLength: 2)
          Link(destination: sairDeepLink("note/\(note.id)")) {
            VStack(alignment: .leading, spacing: 3) {
              HStack(spacing: 5) {
                Image(systemName: "pin.fill")
                  .font(.system(size: 10))
                  .foregroundColor(palette.accent)
                Text(note.title)
                  .font(.system(size: 12.5, weight: .semibold))
                  .foregroundColor(palette.textPrimary)
                  .lineLimit(1)
                Spacer()
              }
              Text(snapshot.privacyMode ? text.privateHidden : note.snippet)
                .font(.system(size: 11.5))
                .foregroundColor(palette.textSecondary)
                .lineLimit(2)
            }
            .padding(10)
            .background(palette.accentSoft)
            .overlay(RoundedRectangle(cornerRadius: 12).stroke(palette.border, lineWidth: 0.8))
            .cornerRadius(12)
          }
        }
      }
    }
    .modifier(WidgetRootPaddingModifier())
    .widgetURL(URL(string: "sair://tasks")!)
  }
}

private func activeTasks(for snapshot: WidgetSnapshot) -> [WidgetTaskItem] {
  if snapshot.dataMode == "high_priority" {
    return snapshot.highPriorityTasks
  }
  return snapshot.tasks
}

private func headerTitle(for snapshot: WidgetSnapshot, text: SairText) -> String {
  switch snapshot.dataMode {
  case "upcoming": return text.upcomingTitle
  case "high_priority": return text.highPriorityTitle
  case "pinned_note": return text.pinnedNoteTitle
  case "summary": return text.summaryTitle
  default: return text.myTasksToday
  }
}

func sairDeepLink(_ path: String) -> URL {
  let encoded = path.addingPercentEncoding(withAllowedCharacters: .urlPathAllowed) ?? path
  return URL(string: "sair://\(encoded)") ?? URL(string: "sair://tasks")!
}

private func primaryURL(snapshot: WidgetSnapshot, primaryTask: WidgetTaskItem?) -> URL {
  if snapshot.dataMode == "pinned_note", let note = snapshot.pinnedNote {
    return sairDeepLink("note/\(note.id)")
  }
  if let task = primaryTask {
    return sairDeepLink("task/\(task.id)")
  }
  return sairDeepLink("tasks")
}

struct SairHomeWidgetEntryView: View {
  @Environment(\.widgetFamily) var family
  @Environment(\.colorScheme) var systemScheme
  let entry: SairTimelineEntry

  var body: some View {
    let palette = SairWidgetPalette.resolve(theme: entry.snapshot.theme, systemScheme: systemScheme)
    let text = SairText(isArabic: entry.snapshot.language != "en")
    let layoutDir: LayoutDirection = entry.snapshot.isRTL ? .rightToLeft : .leftToRight

    Group {
      switch family {
      case .systemSmall:
        SmallHomeWidgetView(snapshot: entry.snapshot, palette: palette, text: text)
      case .systemMedium:
        MediumHomeWidgetView(snapshot: entry.snapshot, palette: palette, text: text)
      case .systemLarge:
        LargeHomeWidgetView(snapshot: entry.snapshot, palette: palette, text: text)
      default:
        MediumHomeWidgetView(snapshot: entry.snapshot, palette: palette, text: text)
      }
    }
    .environment(\.layoutDirection, layoutDir)
    .modifier(WidgetContainerBgModifier(color: palette.canvas))
  }
}

struct WidgetContainerBgModifier: ViewModifier {
  let color: Color

  func body(content: Content) -> some View {
    if #available(iOS 17.0, *) {
      content.containerBackground(color, for: .widget)
    } else {
      ZStack {
        color.ignoresSafeArea()
        content
      }
    }
  }
}

struct WidgetRootPaddingModifier: ViewModifier {
  func body(content: Content) -> some View {
    if #available(iOSApplicationExtension 17.0, *) {
      content
    } else {
      content.padding(14)
    }
  }
}

struct SairHomeWidget: Widget {
  let kind: String = "SairHomeWidget"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: SairTimelineProvider()) { entry in
      SairHomeWidgetEntryView(entry: entry)
    }
    .configurationDisplayName("سير | SAIR")
    .description("عرض مهامك اليومية ونسبة الإنجاز والملاحظات المثبتة.")
    .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
  }
}
