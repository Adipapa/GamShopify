export function parseCsv(text:string):string[][] {
 const rows:string[][]=[];let row:string[]=[];let field="";let quoted=false;
 for(let i=0;i<text.length;i++){const ch=text[i];if(quoted){if(ch==='"'&&text[i+1]==='"'){field+='"';i++;}else if(ch==='"'){quoted=false;}else{field+=ch;}}else if(ch==='"'){quoted=true;}else if(ch===","){row.push(field.trim());field="";}else if(ch==="\n"){row.push(field.trim());if(row.some(v=>v!==""))rows.push(row);row=[];field="";}else if(ch!=="\r"){field+=ch;}}
 if(quoted)throw new Error("CSV contains an unclosed quoted field.");row.push(field.trim());if(row.some(v=>v!==""))rows.push(row);return rows;
}