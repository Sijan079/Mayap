import SignInClient from "@/features/mayap/auth/sign-in-client";

type LoginPageProps = {
  searchParams: Promise<{ next?: string | string[]; error?: string | string[] }>;
};

function first(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  return <SignInClient next={first(params.next)} error={first(params.error)} />;
}
