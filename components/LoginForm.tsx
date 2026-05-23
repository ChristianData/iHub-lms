import { LogIn } from "lucide-react";

type LoginFormProps = {
  error?: string;
  next?: string;
};

export function LoginForm({ error, next }: LoginFormProps) {
  return (
    <form action="/api/login" className="form-card" method="post">
      <span className="eyebrow">Secure LMS access</span>
      <h2 className="page-title">Sign in</h2>
      <input name="next" type="hidden" value={next || ""} />

      <div className="field">
        <label htmlFor="identifier">Email or username</label>
        <input
          autoComplete="username"
          id="identifier"
          name="identifier"
          placeholder="program_manager"
          type="text"
        />
      </div>

      <div className="field">
        <label htmlFor="password">Password</label>
        <input
          autoComplete="current-password"
          id="password"
          name="password"
          placeholder="Password"
          type="password"
        />
      </div>

      <p className="role-note">
        Use your assigned Innovations Hub Liberia LMS account to continue.
      </p>

      {error ? (
        <p className="form-error" role="alert">
          {error === "missing"
            ? "Enter your email or username and password."
            : "The account details you entered do not match an active LMS user."}
        </p>
      ) : null}

      <button className="button" style={{ marginTop: 22, width: "100%" }} type="submit">
        <LogIn size={18} />
        Sign in
      </button>
    </form>
  );
}
