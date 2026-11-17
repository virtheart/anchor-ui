import { redirect } from "next/navigation";

export default function AlipaySettingsRedirect() {
  redirect("/settings/login");
}
