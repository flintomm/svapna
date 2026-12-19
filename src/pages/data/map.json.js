import { cards, questions, links, REGIONS, slugify, WHO } from '../../lib/atlas.js';
import portraits from '../../data/portraits.json';
export function GET() {
  const people = {};
  const records = cards.map(c => {
    const slug = slugify(c.name);
    people[slug] ??= {name:c.name, about:WHO[c.name]?.about, portrait:portraits[slug]?.widths?.[0],standin:portraits[slug]?.standin};
    return {id:c.id, slug, text:c.excerpt, translation:c.translation, place:c.place, kind:c.anchorType,
      lat:c.lat, lng:c.lng, region:c.region, year:c.sortYear, date:c.dateShort, work:c.work, url:c.readUrl,
      checked:c.checked, scores:Object.fromEntries(Object.entries(c.readings).map(([id,r])=>[id,r.score]))};
  });
  const edges = links.map(l=>({...l,a:slugify(l.from[0]),b:slugify(l.to[0])}));
  const prompts = questions.map(({id,plain,steps})=>({id,plain,steps:steps.filter(s=>s.tone!=='none').map(({id,plain,tone})=>({id,plain,tone}))}));
  // Bibliographic relationships added for the atlas. Keep separate from the original data export.
  for (const [a,b,verb,topic,summary,caveat,source] of [
    ['aristotle','plato','studied at the Academy of','Education in Athens','Aristotle came to Athens as a teenager and joined the Academy founded by Plato.','Their association does not imply that they agreed. The two pins are close together in Athens.','aristotle'],
    ['mencius','confucius','worked in the tradition of','Confucian ethics','Mencius developed a Confucian account of how people cultivate the virtues.','The two lived generations apart. This connection describes a tradition of thought.','mencius'],
    ['xunzi','mencius','challenged','Human nature','Xunzi objects to the Mencian account of the goodness of human nature.','They use the term translated as human nature differently, which complicates a direct comparison.','xunzi'],
    ['ibn-rushd-averroes','aristotle','wrote commentaries on','Transmission through commentary','Averroes interpreted Aristotle’s works. Latin translations of his commentaries later circulated in European universities.','The line connects two places in the archive. It does not reconstruct a manuscript route.','arabic-islamic-influence']
  ]) edges.push({id:a+'-'+b,a,b,from:[people[a].name],to:[people[b].name],verb,topic,summary,caveat,year:null,source:'https://plato.stanford.edu/entries/'+source+'/'});
  return Response.json({people,records,edges,prompts,regions:REGIONS});
}
