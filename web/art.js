export const icons=[
'M3 10 12 3l9 7v10H15v-7H9v7H3Z',
'M14 5l5 5M4 20l5-1L21 7l-5-5L4 14Z M13 21h8',
'M12 2 3 6v6q1 7 9 10 8-3 9-10V6Z M8 12l3 3 5-6',
'M11 4H3v16h8M13 4h8v16h-8M12 2v20',
'M3 4h18v5H3zM5 9v11h14V9M10 13h4',
'M12 15a6 6 0 1 1 .1 0M8 14v8l4-3 4 3v-8M10 9l1.5 1.5L14 8',
'M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l4 2',
'M3 7h4m4 0h10M3 17h10m4 0h4M9 5a2 2 0 1 0 .01 0M15 15a2 2 0 1 0 .01 0',
'M5 10V7a7 7 0 0 1 14 0v3M4 10h16v11H4zM12 14v3',
'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1M12 7a5 5 0 1 0 .1 0',
'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z',
'M4 12h16m-6-6 6 6-6 6',
'M5 2h9l5 5v15H5zM13 2v6h6M9 13h6M9 17h4',
'M3 6h7l2 2h9v12H3z']
export function waves(){let p='';for(let j=0;j<35;j++){let d='M-10 '+(82+j*4)+' C135 '+(390-j*7)+' 195 '+(0+j*10)+' 410 '+(193+j*2);p+='<path d="'+d+'"/><path transform="translate(1000 0) scale(-1 1)" d="'+d+'"/>'}return '<svg class="wave" viewBox="0 0 1000 350" preserveAspectRatio="none"><defs><linearGradient id="fade"><stop stop-color="white"/><stop offset=".35" stop-color="black"/><stop offset=".65" stop-color="black"/><stop offset="1" stop-color="white"/></linearGradient><mask id="m"><rect width="1000" height="350" fill="url(#fade)" stroke="none"/></mask></defs><g mask="url(#m)">'+p+'</g></svg>'}
