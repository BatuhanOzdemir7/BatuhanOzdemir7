import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const p = fileURLToPath(new URL('../assets/contribution-scanner.svg', import.meta.url));
const labels = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const colors = ['#122b35','#1b5659','#278f85','#43cdb1','#90ffe8'];
const levels = ['NONE','FIRST_QUARTILE','SECOND_QUARTILE','THIRD_QUARTILE','FOURTH_QUARTILE'];

const escape = value => String(value).replace(/[&<>"']/g, x => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[x]));
const fmt = value => value.toLocaleString('en-US');

export function renderCalendar(calendar) {
  const pending = calendar === null;
  const weeks = pending ? Array.from({length:53}, () => ({contributionDays:[]})) : calendar.weeks;
  if (!Array.isArray(weeks) || weeks.length < 1 || weeks.length > 54 || !weeks.every(w => Array.isArray(w.contributionDays))) {
    throw new Error('Unexpected GitHub calendar shape');
  }
  const days = weeks.flatMap(w => w.contributionDays);
  if (!pending && (!Number.isSafeInteger(calendar.totalContributions) || calendar.totalContributions < 0 || days.length === 0 ||
    days.some(d => !/^\d{4}-\d{2}-\d{2}$/.test(d.date) || !Number.isInteger(d.weekday) || d.weekday < 0 || d.weekday > 6 ||
      !Number.isSafeInteger(d.contributionCount) || d.contributionCount < 0 || !levels.includes(d.contributionLevel)))) {
    throw new Error('Invalid contribution data; previous image has not been overwritten');
  }

  const pitch = 16;
  const size = 12;
  const graphW = weeks.length*pitch - (pitch-size);
  const startX = (1100-graphW)/2;
  const startY = 117;
  const graphH = 6*pitch+size;
  const active = days.filter(d => d.contributionCount>0).length;
  const peak = Math.max(0,...days.map(d => d.contributionCount));
  const total = pending ? '—' : fmt(calendar.totalContributions);
  const activeText = pending ? '—' : fmt(active);
  const peakText = pending ? '—' : fmt(peak);

  let grid = '';
  if (pending) {
    for (let col=0;col<weeks.length;col++) for(let row=0;row<7;row++) {
      grid += `<rect x="${startX+col*pitch}" y="${startY+row*pitch}" width="${size}" height="${size}" rx="2" fill="#10232d" stroke="#203b46" stroke-width=".7"/>`;
    }
  } else {
    weeks.forEach((w,col) => {
      w.contributionDays.forEach(d => {
        grid += `<rect x="${startX+col*pitch}" y="${startY+d.weekday*pitch}" width="${size}" height="${size}" rx="2" fill="${colors[levels.indexOf(d.contributionLevel)]}"><title>${escape(d.date)}: ${fmt(d.contributionCount)} contributions</title></rect>`;
      });
    });
  }

  let monthLabels = '', oldMonth = '', lastMonthCol = -10;
  if (!pending) weeks.forEach((w,col) => {
    const day=w.contributionDays[0];
    if (!day) return;
    const month=day.date.slice(0,7);
    if(month!==oldMonth && col-lastMonthCol>=3 && col<weeks.length-2){
      monthLabels += `<text x="${startX+col*pitch}" y="107" fill="#9bb8c5" text-anchor="start" font-size="10.5">${labels[Number(day.date.slice(5,7))-1]}</text>`;
      oldMonth=month;lastMonthCol=col;
    }
  });

  const dateRange = pending ? 'PUBLIC GITHUB ACTIVITY' : `${days[0].date} to ${days[days.length-1].date}`;
  const legend = pending ? '' : `<text x="470" y="254" font-size="10.5" text-anchor="end" fill="#91b7c3">Less</text>` +
    colors.map((c,i)=>`<rect x="${479+i*15}" y="243" width="11" height="11" rx="2" fill="${c}"/>`).join('') +
    `<text x="560" y="254" font-size="10.5" fill="#91b7c3">More</text>`;
  const pendingLabel = pending ? '<rect x="325" y="144" width="450" height="51" rx="10" fill="#0a1a23" stroke="#39747b"/><text x="550" y="166" text-anchor="middle" font-size="15" font-weight="700" fill="#8df9e9">Waiting for first GitHub Actions sync</text><text x="550" y="184" text-anchor="middle" font-size="11.5" fill="#a2c2cd">The scanner will display real contribution data.</text>' : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="270" viewBox="0 0 1100 270" role="img" aria-labelledby="title desc">
<title id="title">GitHub contribution scanner</title>
<desc id="desc">${pending?'Waiting for initial workflow. No activity data is shown.':`${total} GitHub contributions across ${activeText} active days. Each cell represents one day, with color indicating contribution level.`}</desc>
<defs>
  <linearGradient id="base" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#08131d"/><stop offset="1" stop-color="#0b222c"/></linearGradient>
  <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#203e48" stroke-width=".65"/></pattern>
  <linearGradient id="sweep"><stop stop-color="#50d9db" stop-opacity="0"/><stop offset="1" stop-color="#70ffed" stop-opacity=".38"/></linearGradient>
  <clipPath id="graph"><rect x="${startX}" y="${startY-3}" width="${graphW}" height="${graphH+6}" rx="4"/></clipPath>
  <style>
    text{font-family:Arial,Helvetica,sans-serif}.mono{font-family:Consolas,'Liberation Mono',monospace}
    .scan{animation:sweep 8s linear infinite}
    @keyframes sweep{from{transform:translateX(-80px)}to{transform:translateX(${graphW+40}px)}}
    @media(prefers-reduced-motion:reduce){.scan{display:none;animation:none}}
  </style>
</defs>
<rect x="1" y="1" width="1098" height="268" rx="16" fill="url(#base)" stroke="#31596a" stroke-width="2"/>
<rect x="2" y="2" width="1096" height="266" rx="15" fill="url(#grid)" opacity=".37"/>
<path d="M22 20H100M1000 20H1078M22 250H100M1000 250H1078" stroke="#56d6d4" stroke-width="1.6"/>
<text x="550" y="24" text-anchor="middle" class="mono" font-size="11.5" letter-spacing="2.6" fill="#74f3e6">CONTRIBUTION SCANNER</text>
<g text-anchor="middle">
  <text x="232" y="58" font-size="26" font-weight="800" fill="#e9fbff">${total}</text>
  <text x="232" y="76" font-size="11.5" fill="#94b9c7">CONTRIBUTIONS</text>
  <path d="M391 37V79" stroke="#345764"/>
  <text x="550" y="58" font-size="26" font-weight="800" fill="#92ffeb">${activeText}</text>
  <text x="550" y="76" font-size="11.5" fill="#94b9c7">ACTIVE DAYS</text>
  <path d="M709 37V79" stroke="#345764"/>
  <text x="868" y="58" font-size="26" font-weight="800" fill="#e9fbff">${peakText}</text>
  <text x="868" y="76" font-size="11.5" fill="#94b9c7">BUSIEST DAY</text>
</g>
<path d="M${startX} 89H${startX+graphW}" stroke="#345764" stroke-width=".8"/>
${monthLabels}
<g>${grid}</g>
<g clip-path="url(#graph)"><g class="scan">
  <rect x="${startX-64}" y="${startY-3}" width="64" height="${graphH+6}" fill="url(#sweep)"/>
  <path d="M${startX} ${startY-3}V${startY+graphH+3}" stroke="#a4fff1" stroke-width="1.35" opacity=".85"/>
</g></g>
${pendingLabel}
<text x="114" y="254" class="mono" fill="#91b7c3" font-size="10.5">${escape(dateRange)}</text>
${legend}
<text x="986" y="254" text-anchor="end" class="mono" fill="#91b7c3" font-size="10.5">GITHUB ACTIVITY</text>
</svg>`;
}

async function main(){
  if(process.argv.includes('--placeholder')){
    await writeFile(p,renderCalendar(null),'utf8');
    return;
  }
  const login=process.env.GITHUB_LOGIN;
  const token=process.env.GITHUB_TOKEN;
  if(!login || !/^[A-Za-z0-9-]{1,39}$/.test(login) || !token) throw new Error('Set GITHUB_LOGIN and GITHUB_TOKEN.');
  const query=`query Calendar($login: String!) {
    user(login: $login) { contributionsCollection { contributionCalendar {
      totalContributions
      weeks { contributionDays { date weekday contributionCount contributionLevel } }
    } } }
  }`;
  const response=await fetch('https://api.github.com/graphql',{
    method:'POST',
    headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json','User-Agent':'Profile-Contribution-Scanner'},
    body:JSON.stringify({query,variables:{login}}),
    signal:AbortSignal.timeout(25000)
  });
  if(!response.ok) throw new Error(`GitHub GraphQL returned HTTP ${response.status}`);
  const result=await response.json();
  if(result.errors?.length) throw new Error(`GitHub GraphQL: ${result.errors.map(e=>e.message).join('; ')}`);
  const calendar=result.data?.user?.contributionsCollection?.contributionCalendar;
  if(!calendar) throw new Error('No contribution calendar returned');
  const svg=renderCalendar(calendar);
  await writeFile(p,svg,'utf8');
  console.log('Updated assets/contribution-scanner.svg from GitHub GraphQL.');
}
if(process.argv[1] && fileURLToPath(import.meta.url)===process.argv[1]) main().catch(error=>{console.error(error.message);process.exitCode=1});
