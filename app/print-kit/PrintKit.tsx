import { cookies } from "next/headers";
import { printCookieOk } from "@/server/print-auth";

function Login({ failed, easy }: { failed: boolean; easy: boolean }) {
  return (
    <main className="kit-page">
      <form className="panel kit-login" method="post" action="/api/print/login">
        <input type="hidden" name="kit" value={easy ? "easy" : "standard"} />
        <h1>{easy ? "Print kit with codes" : "Print kit"}</h1>
        <p>Organizer passphrase.</p>
        <label>
          Passphrase
          <input type="password" name="passphrase" autoComplete="current-password" required />
        </label>
        <button className="tap" type="submit">
          Open
        </button>
        {failed ? <p className="nudge">That passphrase does not open the kit.</p> : null}
      </form>
    </main>
  );
}

export async function PrintKit({
  easy,
  searchParams,
}: {
  easy: boolean;
  searchParams: Promise<{ e?: string }>;
}) {
  const params = await searchParams;
  const jar = await cookies();
  if (!printCookieOk(jar.get("print_kit")?.value)) {
    return <Login easy={easy} failed={params.e === "1"} />;
  }
  const { AuthedKit } = await import("./kit");
  return <AuthedKit easy={easy} />;
}
