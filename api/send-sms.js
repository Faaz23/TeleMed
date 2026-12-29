// Disabled in the portfolio preview: unrestricted SMS delivery is not safe.
export default { fetch() {
  return Response.json({error:'SMS delivery is disabled in this portfolio demo.'},
    {status:410,headers:{'Cache-Control':'no-store'}});
}};
