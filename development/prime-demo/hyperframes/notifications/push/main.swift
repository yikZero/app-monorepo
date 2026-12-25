import SwiftUI
import UserNotifications
@main struct OneKeyPush: App {
  @State var state = "asking"
  var body: some Scene { WindowGroup { Text(state).task {
    let ok = (try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge])) ?? false
    state = "granted \(ok)"
  } } }
}
