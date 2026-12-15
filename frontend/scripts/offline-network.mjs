/**
 * API tests must not open a real network socket, Postgres included.
 *
 * A test that points POSTGRES_URL at a made-up host would make the driver ask
 * DNS or the network for it. On a build machine that host can hang until the
 * connect timeout, or forever before one exists. Every outbound socket now
 * fails at once with the same error a network outage gives, so the code under
 * test takes its "store unavailable" path and the build cannot stall.
 *
 * Import this module at the top of a test, before loading any API route.
 */
import net from "node:net";

function refuse() {
  const socket = this;
  const err = new Error("network is disabled in API tests");
  err.code = "ENETUNREACH";
  process.nextTick(() => socket.destroy(err));
  return socket;
}

net.Socket.prototype.connect = refuse;
