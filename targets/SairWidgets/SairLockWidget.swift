import SwiftUI
import WidgetKit

struct SairLockWidgetEntryView: View {
  @Environment(\.widgetFamily) var family
  let entry: SairTimelineEntry

  var body: some View {
    let snapshot = entry.snapshot
    let text = SairText(isArabic: snapshot.language != "en")
    let layoutDir: LayoutDirection = snapshot.isRTL ? .rightToLeft : .leftToRight
    let nearest = snapshot.tasks.first(where: { !$0.completed })

    Group {
      switch family {
      case .accessoryInline:
        HStack(spacing: 4) {
          Image(systemName: snapshot.remainingCount == 0 ? "checkmark.circle" : "circle.inset.filled")
          Text(snapshot.isSignedIn ? text.inlineRemaining(snapshot.remainingCount) : text.brandName)
        }
        .widgetURL(URL(string: "sair://tasks")!)

      case .accessoryCircular:
        let ratio = snapshot.totalCount > 0 ? Double(snapshot.completionRate) / 100.0 : 0.0
        Gauge(value: ratio) {
          Text(text.brandName)
            .font(.system(size: 8, weight: .semibold))
        } currentValueLabel: {
          Text("\(snapshot.remainingCount)")
            .font(.system(size: 16, weight: .bold, design: .rounded))
        }
        .gaugeStyle(.accessoryCircular)
        .widgetURL(URL(string: "sair://tasks")!)

      case .accessoryRectangular:
        VStack(alignment: .leading, spacing: 2) {
          HStack(spacing: 4) {
            Text(text.brandName)
              .font(.system(size: 11, weight: .bold))
            Text("· \(snapshot.remainingCount) \(text.remainingLabel)")
              .font(.system(size: 11))
              .foregroundColor(.secondary)
          }
          if let task = nearest {
            Text(task.title)
              .font(.system(size: 13, weight: .semibold))
              .lineLimit(1)
            if let due = task.dueLabel, !due.isEmpty {
              Text(due)
                .font(.system(size: 11))
                .foregroundColor(.secondary)
                .lineLimit(1)
            }
          } else {
            Text(snapshot.isSignedIn ? text.noPendingTasks : text.signInPrompt)
              .font(.system(size: 12))
              .foregroundColor(.secondary)
              .lineLimit(1)
          }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .widgetURL(
          nearest != nil
            ? URL(string: "sair://task/\(nearest!.id)")!
            : URL(string: "sair://tasks")!
        )

      default:
        Text(text.inlineRemaining(snapshot.remainingCount))
      }
    }
    .environment(\.layoutDirection, layoutDir)
    .modifier(LockContainerBgModifier())
  }
}

struct LockContainerBgModifier: ViewModifier {
  func body(content: Content) -> some View {
    if #available(iOS 17.0, *) {
      content.containerBackground(.clear, for: .widget)
    } else {
      content
    }
  }
}

struct SairLockWidget: Widget {
  let kind: String = "SairLockWidget"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: SairTimelineProvider()) { entry in
      SairLockWidgetEntryView(entry: entry)
    }
    .configurationDisplayName("سير شاشة القفل | SAIR Lock")
    .description("ملخص سريع لمهامك ونسبة الإنجاز على شاشة القفل.")
    .supportedFamilies([.accessoryInline, .accessoryCircular, .accessoryRectangular])
  }
}
