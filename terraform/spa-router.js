// Runs in CloudFront before a file is looked up. Addresses such as /budget are
// pages inside the app, not files, so they get index.html. Requests for real
// files, whose last part contains a dot, pass through. /api/* never comes here,
// so the API's own 404 replies are left alone.
function handler(event) {
  var request = event.request;
  var lastPart = request.uri.split("/").pop();
  if (lastPart.indexOf(".") === -1) request.uri = "/index.html";
  return request;
}
