import { LogOut } from "lucide-react";
import { logoutAction } from "@/app/logout/actions";

export function LogoutButton() {
  return (
    <form action={logoutAction}>
      <button className="icon-button" title="Sign out" type="submit">
        <LogOut size={18} />
      </button>
    </form>
  );
}
