import "package:flutter_test/flutter_test.dart";
import "package:provider/provider.dart";

import "package:linkchat/presentation/app.dart";
import "package:linkchat/presentation/composition/app_container.dart";
import "package:linkchat/presentation/state/session_controller.dart";

void main() {
  testWidgets("LinkChat muestra splash de bootstrap", (tester) async {
    final session = SessionController(AppContainer.instance);
    session.isBootstrapping = true;

    await tester.pumpWidget(
      ChangeNotifierProvider.value(
        value: session,
        child: const LinkChatApp(),
      ),
    );

    expect(find.textContaining("LinkChat"), findsWidgets);
  });
}
