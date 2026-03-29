import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { PlayerProvider } from "@/hooks/use-player";
import { MusicController } from "@/components/MusicController";

// Pages
import Splash from "./pages/splash";
import Register from "./pages/register";
import Loading from "./pages/loading";
import MainMenu from "./pages/menu";
import WaitingRoom from "./pages/waiting-room";
import Gameplay from "./pages/gameplay";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Splash} />
      <Route path="/register" component={Register} />
      <Route path="/loading" component={Loading} />
      <Route path="/menu" component={MainMenu} />
      <Route path="/waiting-room" component={WaitingRoom} />
      <Route path="/gameplay" component={Gameplay} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <PlayerProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </PlayerProvider>
    </QueryClientProvider>
  );
}

export default App;
