function callAPI(meth, uri, data) {
   var xhr = new XMLHttpRequest();
   var resptxt;
   console.log(meth + ':' + uri + ':' + data);
   xhr.open(meth, '.' + uri, false);
   xhr.setRequestHeader('Content-Type', 'text/plain');
   xhr.onload = function () {
     if (xhr.status === 200) {
       resptxt = xhr.responseText;
       console.log(uri);
       console.log(resptxt);
     } else {
       console.log('Error: ' + xhr.status);
     }
   };
   try {
     xhr.send(data);
     return resptxt;
   } catch (e) {
     console.log(e);
     return null;
   }
 }
 function getAPI(uri) {
   return callAPI('GET', uri, '');
 }
 function fetchMeta(uri) {
   return JSON.parse(getAPI(uri));
 }
 