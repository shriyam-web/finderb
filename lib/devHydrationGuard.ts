/**
 * The in-editor preview stamps `data-cursor-ref` onto the server HTML before
 * React hydrates. React then reports a mismatch on every tagged node.
 * Hold those attributes off until hydration finishes, then allow them again
 * so the preview can still point at elements.
 */
export const DEV_HYDRATION_GUARD_SCRIPT = `(function(){
  var ATTR='data-cursor-ref';
  if (window.__finderbCursorRefGuard) return;
  var proto=Element.prototype;
  var setAttribute=proto.setAttribute;
  var setAttributeNS=proto.setAttributeNS;
  var setAttributeNode=proto.setAttributeNode;
  function blocked(name){return name===ATTR;}
  proto.setAttribute=function(name,value){if(blocked(name))return;return setAttribute.call(this,name,value);};
  proto.setAttributeNS=function(ns,name,value){if(blocked(String(name).split(':').pop()))return;return setAttributeNS.call(this,ns,name,value);};
  proto.setAttributeNode=function(attr){if(attr&&blocked(attr.name))return attr;return setAttributeNode.call(this,attr);};
  function strip(node){
    if(!node)return;
    if(node.nodeType===1&&node.hasAttribute&&node.hasAttribute(ATTR))node.removeAttribute(ATTR);
    if(node.querySelectorAll){
      var found=node.querySelectorAll('['+ATTR+']');
      for(var i=0;i<found.length;i++)found[i].removeAttribute(ATTR);
    }
  }
  var observer=new MutationObserver(function(records){
    for(var i=0;i<records.length;i++){
      var record=records[i];
      if(record.type==='attributes'){
        var target=record.target;
        if(target&&target.hasAttribute&&target.hasAttribute(ATTR))target.removeAttribute(ATTR);
        continue;
      }
      var nodes=record.addedNodes;
      for(var j=0;j<nodes.length;j++)strip(nodes[j]);
    }
  });
  observer.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:[ATTR]});
  strip(document.documentElement);
  document.addEventListener('DOMContentLoaded',function(){strip(document.documentElement);},true);
  var released=false;
  window.__finderbCursorRefGuard=function(){
    if(released)return;
    released=true;
    observer.disconnect();
    proto.setAttribute=setAttribute;
    proto.setAttributeNS=setAttributeNS;
    proto.setAttributeNode=setAttributeNode;
    try{delete window.__finderbCursorRefGuard;}catch(e){}
  };
  window.addEventListener('load',function(){
    window.setTimeout(function(){
      if(typeof window.__finderbCursorRefGuard==='function')window.__finderbCursorRefGuard();
    },4000);
  });
})();`;

export function releaseDevHydrationGuard() {
  const release = (window as Window & { __finderbCursorRefGuard?: () => void }).__finderbCursorRefGuard;
  release?.();
}
