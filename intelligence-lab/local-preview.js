/* Embedded workspaces require a shared HTTP origin. A file URL gives frames
   opaque origins in browsers that isolate local files. Keep the user's route. */
(() => {
  if(location.protocol!=='file:')return;
  const preview=new URL('http://127.0.0.1:5193/intelligence-lab/index.html');
  preview.search=location.search;
  preview.hash=location.hash;
  location.replace(preview.href);
})();
