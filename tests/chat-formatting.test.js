import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chatBlocks,inlineParts} from '../src/lib/chatFormatting.js';
test('parses headings, bold, paragraphs and ordered/unordered lists',()=>{
  const blocks=chatBlocks('### Welcome\n\n**Hello** there\n\n- First\n- Second\n\n1. Next');
  assert.deepEqual(blocks.map(x=>x.type),['heading','p','ul','ol']);
  assert.deepEqual(inlineParts(blocks[1].text),[{type:'strong',text:'Hello'},{type:'text',text:' there'}]);
  assert.deepEqual(blocks[2].items,['First','Second']);
});
test('HTML is ordinary text, not an active element',()=>{
  assert.deepEqual(inlineParts('<img src=x onerror=alert(1)>'),[{type:'text',text:'<img src=x onerror=alert(1)>'}]);
});
