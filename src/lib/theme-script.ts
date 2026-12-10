// サーバー側（app/layout.tsx）からも読み込むため、"use client" を付けない

export const THEME_STORAGE_KEY = "theme";
export const THEME_CHANGE_EVENT = "themechange";

// 初回描画より前に <head> で実行し、画面のちらつき（白→黒）を防ぐスクリプト。
// OS の設定が変わったときも、「システム」を選んでいれば追従させる。
// また、ハイドレーション失敗などで React が <html> を作り直して data-theme が
// 消えた場合も、すぐに付け直す。
export const themeInitScript = `(function(){try{
var k=${JSON.stringify(THEME_STORAGE_KEY)},d=document.documentElement,m=window.matchMedia("(prefers-color-scheme: dark)");
function a(){var p=null;try{p=localStorage.getItem(k);}catch(e){}if(p!=="light"&&p!=="dark")p=m.matches?"dark":"light";if(d.dataset.theme!==p)d.dataset.theme=p;}
a();m.addEventListener("change",function(){a();window.dispatchEvent(new Event(${JSON.stringify(THEME_CHANGE_EVENT)}));});
new MutationObserver(function(){if(!d.dataset.theme)a();}).observe(d,{attributes:true,attributeFilter:["data-theme"]});
}catch(e){}})();`;
