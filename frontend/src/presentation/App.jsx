import { useCallback, useEffect, useRef, useState } from "react";
import AppHome from "./pages/app-home";
import AuthPage from "./pages/auth";
import DirectMessagesPage from "./pages/direct-messages";
import JoinInvitePage from "./pages/join-invite";
import LandingPage from "./pages/landing";
import ProfilePage from "./pages/profile";
import ServerPage from "./pages/server";
import { toServerDto } from "../application/dto/mappers.js";
import { setUnauthorizedHandler } from "../infrastructure/http/HttpClient.js";
import {
  clearAuthSessionUseCase,
  joinInvitationUseCase,
  resolveInvitationUseCase,
  saveAuthSessionUseCase,
  validateStoredSessionUseCase,
} from "./composition/container.js";

function getRoute(pathname = window.location.pathname) {
  const segments = pathname.split("/").filter(Boolean);

  if (segments[0] === "invite" && segments[1]) {
    return { screen: "join-invite", inviteCode: decodeURIComponent(segments[1]) };
  }

  if (pathname === "/register") return { screen: "register" };
  if (pathname === "/login") return { screen: "login" };
  if (pathname === "/app/profile") return { screen: "profile" };
  if (pathname === "/app/messages") return { screen: "messages" };
  if (pathname === "/app") return { screen: "home" };

  return { screen: "landing" };
}

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [selectedServer, setSelectedServer] = useState(null);
  const [directMessagesOpen, setDirectMessagesOpen] = useState(false);
  const [dmTargetUser, setDmTargetUser] = useState(null);
  const [userServers, setUserServers] = useState([]);
  const [pendingInvite, setPendingInvite] = useState(null);
  const [authNotice, setAuthNotice] = useState("");
  const [route, setRoute] = useState(() => getRoute());
  const handlingUnauthorized = useRef(false);

  const navigate = useCallback((path, { replace = false } = {}) => {
    if (replace) {
      window.history.replaceState({}, "", path);
    } else {
      window.history.pushState({}, "", path);
    }

    setRoute(getRoute(path));
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  const forceLogoutToLogin = useCallback(() => {
    if (handlingUnauthorized.current) return;
    handlingUnauthorized.current = true;

    clearAuthSessionUseCase.execute();
    setCurrentUser(null);
    setSelectedServer(null);
    setDirectMessagesOpen(false);
    setDmTargetUser(null);
    setUserServers([]);
    setPendingInvite(null);
    window.history.replaceState({}, "", "/login");
    setRoute({ screen: "login" });
    setAuthNotice("Tu sesión expiró. Inicia sesión de nuevo.");

    queueMicrotask(() => {
      handlingUnauthorized.current = false;
    });
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const user = await validateStoredSessionUseCase.execute();
      if (cancelled) return;

      setCurrentUser(user);
      setSessionReady(true);

      const current = getRoute();
      if (["home", "profile", "messages"].includes(current.screen) && !user) {
        window.history.replaceState({}, "", "/login");
        setRoute({ screen: "login" });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      forceLogoutToLogin();
    });
    return () => setUnauthorizedHandler(null);
  }, [forceLogoutToLogin]);

  const handleServersLoaded = useCallback((servers) => {
    setUserServers(servers);
  }, []);

  const handleServerJoined = useCallback((server) => {
    setUserServers((currentServers) => {
      const alreadyExists = currentServers.some(
        (currentServer) => currentServer.id === server.id,
      );
      return alreadyExists ? currentServers : [...currentServers, server];
    });
    setSelectedServer(server);
  }, []);

  useEffect(() => {
    if (route.screen === "messages") {
      setDirectMessagesOpen(true);
      return;
    }

    setDirectMessagesOpen(false);

    if (route.screen !== "messages") {
      setDmTargetUser(null);
    }
  }, [route.screen]);

  useEffect(() => {
    const handlePopState = () => {
      const nextRoute = getRoute();

      if (
        ["home", "profile", "messages"].includes(nextRoute.screen) &&
        !currentUser
      ) {
        window.history.replaceState({}, "", "/login");
        setRoute({ screen: "login" });
        return;
      }

      setRoute(nextRoute);
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [currentUser]);

  const resolveInvite = useCallback(async (code) => {
    return resolveInvitationUseCase.execute({ code });
  }, []);

  async function joinInviteWithCurrentSession(invite) {
    const data = await joinInvitationUseCase.execute({ code: invite.code });
    const joinedServer = data.server
      ? toServerDto(data.server, data.member?.role ?? "member")
      : invite.server;

    setPendingInvite(null);
    handleServerJoined(joinedServer);
    navigate("/app", { replace: true });
  }

  function handleJoinInvite(code) {
    navigate(`/invite/${encodeURIComponent(code.trim())}`);
  }

  async function handleInviteContinue(invite) {
    if (!currentUser) {
      setPendingInvite(invite);
      navigate("/login");
      return;
    }

    await joinInviteWithCurrentSession(invite);
  }

  async function handleAuthenticated(user, token) {
    const normalizedUser = saveAuthSessionUseCase.execute({ user, token });
    setCurrentUser(normalizedUser);
    setAuthNotice("");

    if (pendingInvite) {
      await joinInviteWithCurrentSession(pendingInvite);
      return;
    }

    navigate("/app", { replace: true });
  }

  function handleRegistered(message) {
    setAuthNotice(message || "Cuenta lista. Ya puedes iniciar sesión.");
    navigate("/login", { replace: true });
  }

  function handleAuthBack() {
    if (pendingInvite) {
      navigate(`/invite/${encodeURIComponent(pendingInvite.code)}`);
      return;
    }

    navigate("/");
  }

  function handleBackToLanding() {
    setPendingInvite(null);
    setSelectedServer(null);
    setDirectMessagesOpen(false);
    setDmTargetUser(null);
    setUserServers([]);
    navigate("/");
  }

  function handleOpenDirectMessages() {
    setSelectedServer(null);
    setDmTargetUser(null);
    setDirectMessagesOpen(true);
    navigate("/app/messages");
  }

  function handleMessageUser(user) {
    setSelectedServer(null);
    setDmTargetUser(user);
    setDirectMessagesOpen(true);
    navigate("/app/messages");
  }

  function handleCloseDirectMessages() {
    setDirectMessagesOpen(false);
    setDmTargetUser(null);
    navigate("/app");
  }

  function handleServerSelected(server) {
    setDirectMessagesOpen(false);
    setDmTargetUser(null);
    setSelectedServer(server);
    navigate("/app");
  }

  function handleServerUpdated(server) {
    setSelectedServer((current) =>
      current?.id === server.id ? { ...current, ...server } : current,
    );
    setUserServers((currentServers) =>
      currentServers.map((item) =>
        item.id === server.id ? { ...item, ...server } : item,
      ),
    );
  }

  function handleServerLeft(serverId) {
    setUserServers((currentServers) =>
      currentServers.filter((item) => item.id !== serverId),
    );
    setSelectedServer(null);
    navigate("/app");
  }

  function handleLogout() {
    setSelectedServer(null);
    setDirectMessagesOpen(false);
    setDmTargetUser(null);
    setUserServers([]);
    setPendingInvite(null);
    setCurrentUser(null);
    clearAuthSessionUseCase.execute();
    navigate("/", { replace: true });
  }

  function handleProfileSaved(user) {
    const normalizedUser = saveAuthSessionUseCase.execute({ user });
    setCurrentUser(normalizedUser);
  }

  if (!sessionReady) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-200">
        <p className="text-sm font-medium tracking-wide text-slate-400">
          Cargando sesión…
        </p>
      </main>
    );
  }

  if (route.screen === "join-invite") {
    return (
      <JoinInvitePage
        code={route.inviteCode}
        currentUser={currentUser}
        onBack={handleBackToLanding}
        onContinue={handleInviteContinue}
        onLoadInvite={resolveInvite}
      />
    );
  }

  if (route.screen === "register" || route.screen === "login") {
    const mode = route.screen;

    return (
      <AuthPage
        key={mode}
        mode={mode}
        notice={mode === "login" ? authNotice : ""}
        helperText={
          pendingInvite
            ? `Crea una cuenta o inicia sesión para unirte a ${pendingInvite.server.name}.`
            : undefined
        }
        onAuthenticated={handleAuthenticated}
        onBack={handleAuthBack}
        onRegistered={handleRegistered}
        onSwitchMode={(nextMode) => navigate(`/${nextMode}`)}
      />
    );
  }

  if (route.screen === "landing") {
    return (
      <LandingPage
        currentUser={currentUser}
        onJoinInvite={handleJoinInvite}
        onLogin={() => navigate("/login")}
        onRegister={() => navigate("/register")}
        onEnterApp={() => navigate(currentUser ? "/app" : "/login")}
      />
    );
  }

  if (!currentUser) {
    return (
      <AuthPage
        key="login-guard"
        mode="login"
        notice={authNotice}
        onAuthenticated={handleAuthenticated}
        onBack={handleAuthBack}
        onRegistered={handleRegistered}
        onSwitchMode={(nextMode) => navigate(`/${nextMode}`)}
      />
    );
  }

  if (route.screen === "profile") {
    return (
      <ProfilePage
        currentUser={currentUser}
        onBack={() => navigate("/app")}
        onLogout={handleLogout}
        onProfileSaved={handleProfileSaved}
      />
    );
  }

  if (route.screen === "messages" || directMessagesOpen) {
    return (
      <DirectMessagesPage
        currentUser={currentUser}
        initialPeer={dmTargetUser}
        servers={userServers}
        onBack={handleCloseDirectMessages}
        onLogout={handleLogout}
        onOpenDirectMessages={handleOpenDirectMessages}
        onProfile={() => navigate("/app/profile")}
        onServerJoined={handleServerJoined}
        onServerSelected={handleServerSelected}
      />
    );
  }

  if (selectedServer) {
    return (
      <ServerPage
        key={selectedServer.id}
        currentUser={currentUser}
        server={selectedServer}
        servers={userServers}
        onBack={() => {
          setSelectedServer(null);
          navigate("/app");
        }}
        onLogout={handleLogout}
        onMessageUser={handleMessageUser}
        onOpenDirectMessages={handleOpenDirectMessages}
        onProfile={() => navigate("/app/profile")}
        onServerJoined={handleServerJoined}
        onServerLeft={handleServerLeft}
        onServerSelected={handleServerSelected}
        onServerUpdated={handleServerUpdated}
      />
    );
  }

  return (
    <AppHome
      currentUser={currentUser}
      onLogout={handleLogout}
      onMessageUser={handleMessageUser}
      onOpenDirectMessages={handleOpenDirectMessages}
      onProfile={() => navigate("/app/profile")}
      onServerJoined={handleServerJoined}
      onServerSelected={handleServerSelected}
      onServersLoaded={handleServersLoaded}
    />
  );
}

export default App;
