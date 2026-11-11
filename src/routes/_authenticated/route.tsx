import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { clientFor, portalFor } from "@/lib/sb";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data } = await clientFor(portalFor(location.pathname)).auth.getUser();
    if (!data.user) throw redirect({ to: "/" });
  },
  component: () => <Outlet />,
});
