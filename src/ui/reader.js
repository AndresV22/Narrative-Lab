import { sortByOrder,stripHtml } from '../core/utils.js';
import {resolveFragment} from '../domain/fragments.js';

function fragments(book){
 const items=[];
 function add(kind,id,title,chapterId){
 const source=resolveFragment(book,kind,id,chapterId);
 items.push({kind,id,title,chapterId,source});
 }
 if(stripHtml(book.prologue))add('prologue','prologue','Prólogo');
 for(const ch of sortByOrder(book.chapters)){
 if(ch.excluded)continue;
 add('chapter',ch.id,ch.title);
 for(const sc of sortByOrder(ch.scenes))if(!sc.excluded)add('scene',sc.id,sc.title,ch.id);
 }
 if(stripHtml(book.epilogue))add('epilogue','epilogue','Epílogo');
 return items;
}

function textNodes(root){
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 const nodes=[];
 while(walker.nextNode())nodes.push(walker.currentNode);
 return nodes;
}

function point(root,offset){
 const range=document.createRange();
 for(const node of textNodes(root)){
 if(offset<node.length){range.setStart(node,offset);range.setEnd(node,offset+1);return range;}
 offset-=node.length;
 }
 return root;
}

// Reconstruir solo etiquetas de lectura. El contenido del respaldo nunca se inserta como HTML activo.
function draw(item){
 const template=document.createElement('template');
 template.innerHTML=item.source.read();
 function copy(node,parent){
 if(node.nodeType===3){parent.append(node.data);return;}
 if(node.nodeType!==1)return;
 const el=document.createElement(node.matches('p,div,br,ul,ol,li,blockquote,b,strong,i,em,u,s,sub,sup,h1,h2,h3,hr')?node.localName:'span');
 for(const key of ['nlCommentId','nlHighlightId'])if(node.dataset[key])el.dataset[key]=node.dataset[key];
 for(const child of node.childNodes)copy(child,el);
 parent.append(el);
 }
 item.body.replaceChildren();
 for(const child of template.content.childNodes)copy(child,item.body);
}

export function setupReader(dialog,app,book){
 const section=dialog.querySelector('section'),article=dialog.querySelector('article'),form=dialog.querySelector('form');
 const nav=dialog.querySelector('nav'),index=nav.querySelector('ol');
 const items=fragments(book);
 const storage='nl-read:'+book.id;
 let current=items[0],offset=0;
 const button=(label,fn,parent=form)=>{
 const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;
 if(parent===form)parent.querySelector('details').before(b);else parent.append(b);
 return b;
 };
 function save(){
 if(!current)return;
 try{localStorage.setItem(storage,JSON.stringify({kind:current.kind,id:current.id,offset}));localStorage.setItem('nl-last-reader',book.id);}catch{/* Sesión local */}
 }
 function go(item,pos=0){
 if(!item)return;
 current=item;offset=pos;
 item.heading.tabIndex=-1;item.heading.focus({preventScroll:true});
 const target=pos?point(item.body,pos):item.heading;
 section.scrollTop+=target.getBoundingClientRect().top-section.getBoundingClientRect().top-6;
 save();
 }
 function locate(){
 const top=section.getBoundingClientRect().top;
 if(article.getBoundingClientRect().top>top+10)return;
 current=items.find(i=>i.body.getBoundingClientRect().bottom>top+8)||items.at(-1);
 if(!current)return;
 offset=0;
 for(const n of textNodes(current.body)){
 const range=document.createRange();range.selectNodeContents(n);
 if(range.getBoundingClientRect().bottom>top+8){
 let a=0,b=n.length;
 while(a<b){const mid=(a+b)>>1;range.setEnd(n,mid+1);if(range.getBoundingClientRect().bottom>top+8)b=mid;else a=mid+1;}
 offset+=a;break;
 }
 offset+=n.length;
 }
 save();
 }
 const heading=document.createElement('h1');heading.textContent=book.name;article.append(heading);
 if(book.author){const by=document.createElement('p');by.textContent=book.author;article.append(by);}
 let chapter;
 for(const item of items){
 const scene=item.kind==='scene';
 item.heading=document.createElement(scene?'h3':'h2');
 item.heading.textContent=item.title||'Sin título';
 item.body=document.createElement('div');item.body.className='nl-prose';
 draw(item);article.append(item.heading,item.body);
 const entry=document.createElement('li');
 button(item.heading.textContent,()=>go(item),entry);
 if(scene){
 if(!chapter.querySelector('ul'))chapter.append(document.createElement('ul'));
 chapter.querySelector('ul').append(entry);
 }else{index.append(entry);chapter=entry;}
 }
 if(!items.length){nav.remove();return;}
 button('↑ Índice',()=>{section.scrollTop=0;index.querySelector('button').focus({preventScroll:true});});
 button('Desde el inicio',()=>go(items[0]));
 section.addEventListener('scroll',locate);
 let saved;
 try{saved=JSON.parse(localStorage.getItem(storage));}catch{/* Posición no disponible */}
 const last=items.find(i=>i.kind===saved?.kind&&i.id===saved.id);
 if(last)go(last,saved.offset);
}
