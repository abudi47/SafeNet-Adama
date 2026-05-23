/**
 * Run non-critical work after the HTTP response is sent (next event-loop tick).
 */
function deferPostResponse(work) {
  setImmediate(() => {
    Promise.resolve()
      .then(work)
      .catch((err) => console.error('[deferPostResponse]', err?.message || err));
  });
}

module.exports = { deferPostResponse };
