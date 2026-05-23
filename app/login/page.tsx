import { Brand } from "@/components/Brand";
import { LoginForm } from "@/components/LoginForm";

type LoginPageProps = {
  searchParams: Promise<{
    error?: string;
    next?: string;
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;

  return (
    <main className="login-page">
      <section className="login-art">
        <Brand />
        <h1>Manage learning across Innovations Hub Liberia.</h1>
      </section>

      <section className="login-panel">
        <LoginForm error={params.error} next={params.next} />
      </section>
    </main>
  );
}
