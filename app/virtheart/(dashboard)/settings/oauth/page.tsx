import { redirect } from "next/navigation";

export default function OAuthSettingsRedirect() {
  redirect("/virtheart/settings/login");
}
