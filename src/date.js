/** @param {string} iso */
export function displayDate(iso){
  return iso.replace(/^(\d{4})-(\d{1,2})-(\d{1,2})$/,(_,y,m,d)=>[y,m.padStart(2,'0'),d.padStart(2,'0')].join('.'))
}
