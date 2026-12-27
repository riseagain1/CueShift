const shapes={
plus:'M12 5v14M5 12h14',minus:'M5 12h14',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3l-1 1v1M12 17v.1',
file:'M3 19V6h7l2 2h9v11z M12 11v5m-2.5-2.5h5',download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
play:'M7 4l13 8-13 8z',pause:'M8 5v14m8-14v14',prev:'M5 5v14m14-14L8 12l11 7z',next:'M19 5v14M5 5l11 7-11 7z',
loop:'M3 11V8c0-2 1-3 3-3h13l-3-3m3 3-3 3M21 13v3c0 2-1 3-3 3H5l3-3m-3 3 3 3',
cc:'M2 5h20v14H2zM10 10a3 3 0 1 0 0 4m8-4a3 3 0 1 0 0 4',
volume:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q6 7 0 14',mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
unlock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0M12 14v3',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',
cuts:'M3 4h18v16H3zM10 4v16m5-16v16',undo:'M9 4L3 10l6 6m-6-6h12c5 0 7 4 5 9',redo:'M15 4l6 6-6 6m6-6H9c-5 0-7 4-5 9',
split:'M12 3v18M8 6H3v12h5m8-12h5v12h-5',merge:'M3 6h18v12H3zM7 9l3 3-3 3m10-6-3 3 3 3',flag:'M5 21V4h14l-3 5 3 5H5',
terminal:'M3 6l6 6-6 6m9 0h9',enter:'M20 5v10H4m5-5-5 5 5 5',close:'M5 5l14 14M19 5 5 19'
};
export function icon(node,symbol){
 node.querySelector('svg')?.remove();
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 for(const [k,v] of Object.entries({viewBox:'0 0 24 24',stroke:'currentColor','stroke-width':'1.8','stroke-linecap':'round','stroke-linejoin':'round',fill:'none','aria-hidden':'true'}))svg.setAttribute(k,v);
 const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',shapes[symbol]);svg.append(path);node.prepend(svg);
}
