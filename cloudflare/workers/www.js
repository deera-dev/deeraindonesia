export default {
  fetch(request) {
    const url = new URL(request.url);
    url.protocol = "https:";
    url.host = "deera.id";
    url.port = "";
    return Response.redirect(url.href, 308);
  },
};
