// A deliberately small Markdown subset. Render only text and React elements,
// never raw HTML or active links from model output.
export function inlineParts(text) {
  return String(text).split(/(\*\*[^*\n]+\*\*|`[^`\n]+`|\*[^*\n]+\*)/g).filter(Boolean).map(part => {
    if (part.startsWith('**') && part.endsWith('**')) return {type:'strong',text:part.slice(2,-2)};
    if (part.startsWith('`') && part.endsWith('`')) return {type:'code',text:part.slice(1,-1)};
    if (part.startsWith('*') && part.endsWith('*')) return {type:'em',text:part.slice(1,-1)};
    return {type:'text',text:part};
  });
}
export function chatBlocks(content) {
  const blocks=[];
  let paragraph=[], list=null;
  function flush() {
    if (paragraph.length) {blocks.push({type:'p',text:paragraph.join(' ')});paragraph=[];}
    if (list) {blocks.push(list);list=null;}
  }
  for (const raw of String(content).split(/\r?\n/)) {
    const line=raw.trim();
    if (!line) {flush();continue;}
    const heading=line.match(/^#{1,6}\s+(.+)$/);
    if (heading) {flush();blocks.push({type:'heading',text:heading[1]});continue;}
    const item=line.match(/^(?:([-*•])\s+|(\d+)[.)]\s+)(.+)$/);
    if (item) {
      if (paragraph.length) flush();
      const type=item[2]?'ol':'ul';
      if (list && list.type!==type) flush();
      if (!list) list={type,items:[]};
      list.items.push(item[3]);continue;
    }
    if (list) flush();
    paragraph.push(line);
  }
  flush();return blocks;
}
