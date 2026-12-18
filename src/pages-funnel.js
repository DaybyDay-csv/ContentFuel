// pages-funnel.js — landings y thankyous de captación propia (VSL / guía / quiz / muestra / llamada).
// Regla de casa: página de campaña, no página SEO. Reutiliza la marca de brand.js y no depende de
// pages-client.js. Sin framework, sin emojis como iconos y con la marca en crema/marrón/oro.

import { BRAND_CSS, LOGO_SVG, ico } from "./brand.js";
import { plannerRuntime } from "./planner-tools.js";
import { performanceRuntime } from "./performance-tools.js";
import { demoRuntime } from "./demo-tools.js";
import { playRuntime } from "./playbook-tools.js";

const FUNNEL_CSS = `
  :root{
    --f-hero:56px;
    --f-title:34px;
    --f-sub:18px;
    --radius:14px;
    --pad:20px;
    --max:1080px;
    --ink:#413326;
    --paper:#F8F4E9;
    --line:#E4E0D8;
    --accent:#413326;
    --accent2:#B8860B;
    --dark:#17161C;
  }
  body{
    background:var(--paper);
    color:var(--ink);
    font-family:Inter,Arial,sans-serif;
    -webkit-font-smoothing:antialiased;
    line-height:1.6;
  }
  header, main, section, footer{
    padding-inline:18px;
  }
  .shell{
    max-width:var(--max);
    margin-inline:auto;
  }
  .shell,.hero-grid,.grid-2,.grid-3,.thank-you,.doc{
    min-width:0;
  }
  header.top{
    padding-block:18px;
    border-bottom:1px solid var(--line);
  }
  .brand{
    display:flex;
    align-items:center;
    min-height:32px;
    gap:10px;
    color:var(--ink);
    font-weight:700;
    font-size:14px;
    letter-spacing:.02em;
  }
  .brand svg{
    color:var(--ink);
  }
  header.top .row{
    flex-wrap:nowrap;
  }
  header.top .cta{
    white-space:nowrap;
  }
  .cta{
    display:inline-flex;
    align-items:center;
    gap:8px;
    padding:11px 18px;
    border-radius:999px;
    border:1.5px solid var(--ink);
    color:var(--ink);
    font-weight:600;
    text-decoration:none;
    background:transparent;
    transition:background-color .16s ease, color .16s ease, border-color .16s ease;
  }
  .cta.primary{
    background:var(--ink);
    color:var(--paper);
    border-color:var(--ink);
  }
  .cta.accent{
    background:var(--accent);
    color:#fff;
    border-color:var(--accent);
  }
  .cta.ghost{
    border-color:var(--line);
    color:var(--ink);
  }
  .cta.primary:hover,.cta.accent:hover{
    filter:brightness(.92);
  }
  .cta.ghost:hover{
    background:#fff;
  }
  section.hero{
    padding-block:56px 44px;
    background:var(--paper);
    border-bottom:1px solid var(--line);
  }
  .hero-grid{
    display:grid;
    grid-template-columns:1.1fr .9fr;
    gap:32px;
    align-items:center;
  }
  h1.hero-title{
    font-family:Helvetica,"Helvetica Neue",Arial,sans-serif;
    font-weight:700;
    font-size:clamp(32px, 5.4vw, var(--f-hero));
    line-height:1.08;
    letter-spacing:-.02em;
    margin:0 0 16px;
  }
  .hero-sub{
    font-size:var(--f-sub);
    color:#5b5245;
    margin:0 0 22px;
  }
  .hero-tags{
    display:flex;
    flex-wrap:wrap;
    gap:10px;
    margin-top:22px;
  }
  .tag{
    display:inline-flex;
    align-items:center;
    gap:7px;
    padding:7px 12px;
    border-radius:999px;
    border:1px solid var(--line);
    background:#fff;
    font-size:13px;
    font-weight:600;
  }
  .panel{
    background:#fff;
    border:1px solid var(--line);
    border-radius:var(--radius);
    padding:20px;
    overflow:hidden;
  }
  .panel-title{
    font-family:Helvetica,"Helvetica Neue",Arial,sans-serif;
    font-size:22px;
    font-weight:700;
    margin-bottom:14px;
  }
  .panel-row{
    display:flex;
    align-items:flex-start;
    gap:12px;
    padding-block:10px;
    border-bottom:1px solid var(--line);
  }
  .panel-row:last-child{
    border-bottom:0;
  }
  .panel-row b{
    font-weight:700;
  }
  .chip{
    display:inline-block;
    padding:4px 10px;
    border-radius:999px;
    font-size:12px;
    font-weight:700;
    background:var(--paper);
    border:1px solid var(--line);
    color:var(--ink);
  }
  .chip.accent{
    background:var(--accent);
    color:#fff;
    border-color:var(--accent);
  }
  section.block{
    padding-block:48px;
  }
  .block-title{
    font-family:Helvetica,"Helvetica Neue",Arial,sans-serif;
    font-size:28px;
    font-weight:700;
    margin:0 0 12px;
    letter-spacing:-.02em;
  }
  .block-sub{
    font-size:17px;
    color:#5b5245;
    margin:0 0 24px;
  }
  .grid-3{
    display:grid;
    grid-template-columns:repeat(3, 1fr);
    gap:18px;
  }
  .grid-2{
    display:grid;
    grid-template-columns:1fr 1fr;
    gap:18px;
  }
  .card{
    background:#fff;
    border:1px solid var(--line);
    border-radius:var(--radius);
    padding:20px;
  }
  .card h3{
    font-family:Helvetica,"Helvetica Neue",Arial,sans-serif;
    font-size:21px;
    font-weight:700;
    margin:0 0 10px;
  }
  .card p{
    margin:0;
    color:#5b5245;
  }
  .num{
    display:inline-block;
    margin-bottom:12px;
    font-family:Helvetica,"Helvetica Neue",Arial,sans-serif;
    font-size:16px;
    font-weight:700;
    color:#8A6408;
    letter-spacing:.04em;
  }
  .stage{
    position:relative;
    background:var(--dark);
    color:var(--paper);
    border-radius:var(--radius);
    overflow:hidden;
  }
  .stage-note{
    padding:26px;
    font-size:15px;
    line-height:1.6;
  }
  .stage-note b{
    color:#fff;
  }
  .stage-note span{
    display:block;
    margin-top:10px;
    color:#bbb3a8;
  }
  .stage-note code{
    font-family:Inter,Arial,sans-serif;
    background:#222126;
    padding:3px 7px;
    border-radius:6px;
    font-size:13px;
  }
  .form-card{
    background:#fff;
    border:1px solid var(--line);
    border-radius:var(--radius);
    padding:22px;
  }
  .form-grid{
    display:grid;
    grid-template-columns:1fr 1fr;
    gap:12px;
  }
  .field label{
    display:block;
    font-size:14px;
    font-weight:600;
    margin-bottom:6px;
  }
  .field input,.field textarea,.field select{
    width:100%;
    padding:12px 14px;
    border-radius:10px;
    border:1.5px solid var(--line);
    background:var(--paper);
    font-size:16px;
    color:var(--ink);
    outline:none;
    transition:border-color .16s ease;
  }
  .field textarea{
    min-height:84px;
    resize:vertical;
  }
  .field input:focus,.field textarea:focus,.field select:focus{
    border-color:var(--accent);
  }
  .field input:focus-visible,.field textarea:focus-visible,.field select:focus-visible{
    outline:2px solid var(--accent);
    outline-offset:2px;
  }
  .form-group{
    grid-column:1 / -1;
    border:0;
    border-top:1px solid var(--line);
    padding-top:18px;
    margin-top:6px;
  }
  .form-group legend{
    padding:0 10px 0 0;
    font-family:Helvetica,"Helvetica Neue",Arial,sans-serif;
    font-size:20px;
    font-weight:700;
  }
  .form-group .form-grid{
    margin-top:14px;
  }
  .field input::placeholder,.field textarea::placeholder{
    color:#655C50;
    opacity:1;
  }
  .field-error{
    color:#C0392B;
    font-size:14px;
    margin-top:6px;
    display:none;
  }
  .field-error.visible{
    display:block;
  }
  .form-actions{
    grid-column:1 / -1;
    display:flex;
    align-items:center;
    gap:12px;
    flex-wrap:wrap;
  }
  .btn{
    padding:12px 22px;
    border-radius:999px;
    border:0;
    background:var(--ink);
    color:var(--paper);
    font-weight:700;
    font-size:15px;
    cursor:pointer;
    transition:filter .16s ease;
  }
  .btn.accent{
    background:var(--accent);
    color:#fff;
  }
  .btn:hover{
    filter:brightness(.92);
  }
  .btn:disabled{
    opacity:.6;
    cursor:not-allowed;
  }
  .note{
    font-size:14px;
    color:#5b5245;
    margin-top:10px;
  }
  .msg{
    min-height:18px;
    font-size:14px;
    font-weight:600;
    color:var(--accent);
  }
  .msg.bad{
    color:#C0392B;
  }
  section.faq{
    padding-block:44px;
  }
  .faq-item{
    background:#fff;
    border:1px solid var(--line);
    border-radius:var(--radius);
    padding:16px 18px;
  }
  .faq-item summary{
    font-weight:700;
    cursor:pointer;
    font-size:16px;
  }
  .faq-item p{
    margin-top:10px;
    color:#5b5245;
    font-size:15px;
  }
  footer.bottom{
    padding-block:32px 40px;
    border-top:1px solid var(--line);
    background:#fff;
  }
  footer.bottom p{
    margin:0;
    font-size:14px;
    color:#5b5245;
  }
  footer.bottom a{
    color:var(--ink);
    text-decoration:none;
    border-bottom:1px solid var(--line);
  }
  .row{
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    gap:12px;
  }
  .sp{
    flex:1;
  }
  .quiz-wrap{
    max-width:720px;
    margin-inline:auto;
  }
  .quiz-progress{
    height:6px;
    background:var(--line);
    border-radius:999px;
    overflow:hidden;
    margin-bottom:24px;
  }
  .quiz-progress i{
    display:block;
    height:100%;
    background:var(--accent);
    transition:width .2s ease;
  }
  .quiz-question{
    background:#fff;
    border:1px solid var(--line);
    border-radius:var(--radius);
    padding:24px;
  }
  .quiz-question h2{
    font-family:Helvetica,"Helvetica Neue",Arial,sans-serif;
    font-size:26px;
    font-weight:700;
    margin:0 0 18px;
  }
  .quiz-answers{
    display:grid;
    gap:12px;
  }
  .quiz-answers button{
    text-align:left;
    padding:14px 18px;
    border-radius:12px;
    border:1.5px solid var(--line);
    background:var(--paper);
    font-size:15px;
    cursor:pointer;
    transition:background-color .16s ease, border-color .16s ease;
  }
  .quiz-answers button:hover{
    background:#fff;
    border-color:var(--accent);
  }
  .quiz-result{
    background:#fff;
    border:1px solid var(--line);
    border-radius:var(--radius);
    padding:24px;
  }
  .quiz-result h2{
    font-family:Helvetica,"Helvetica Neue",Arial,sans-serif;
    font-size:30px;
    font-weight:700;
    margin:0 0 12px;
  }
  .quiz-result p{
    color:#5b5245;
    font-size:16px;
    margin:0 0 14px;
  }
  .result-bars{
    display:grid;
    gap:10px;
    margin-block:18px;
  }
  .result-bar{
    display:grid;
    grid-template-columns:180px 1fr 40px;
    align-items:center;
    gap:10px;
    font-size:14px;
  }
  .result-bar span:first-child{
    font-weight:600;
  }
  .result-bar i{
    height:8px;
    border-radius:999px;
    background:var(--line);
    display:block;
    overflow:hidden;
  }
  .result-bar i b{
    display:block;
    height:100%;
    background:var(--accent);
  }
  .result-bar span:last-child{
    font-variant-numeric:tabular-nums;
    text-align:right;
  }
  .thank-you{
    max-width:760px;
    margin-inline:auto;
    background:#fff;
    border:1px solid var(--line);
    border-radius:var(--radius);
    padding:30px;
  }
  .thank-you h1{
    font-family:Helvetica,"Helvetica Neue",Arial,sans-serif;
    font-size:32px;
    font-weight:700;
    margin:0 0 14px;
  }
  .thank-you p{
    color:#5b5245;
    font-size:16px;
    margin:0 0 14px;
  }
  .steps{
    display:grid;
    gap:12px;
    margin-top:22px;
  }
  .steps li{
    list-style:none;
    background:var(--paper);
    border:1px solid var(--line);
    border-radius:12px;
    padding:14px 16px;
  }
  .steps li b{
    display:block;
    margin-bottom:4px;
  }
  .steps li span{
    color:#5b5245;
    font-size:14px;
  }
  ul.clean,ol.clean{
    list-style:none;
    padding:0;
    margin:0;
  }
  ul.clean li,ol.clean li{
    background:#fff;
    border:1px solid var(--line);
    border-radius:12px;
    padding:14px 16px;
    margin-bottom:10px;
  }
  .accordion{
    background:#fff;
    border:1px solid var(--line);
    border-radius:12px;
    padding:14px 16px;
  }
  .accordion details{
    padding-block:6px;
  }
  .accordion details+details{
    border-top:1px solid var(--line);
  }
  .accordion summary{
    font-weight:700;
    cursor:pointer;
  }
  .accordion p{
    margin:8px 0 0;
    color:#5b5245;
    font-size:15px;
  }
  .doc{
    background:#fff;
    border:1px solid var(--line);
    border-radius:var(--radius);
    padding:28px;
  }
  .doc h2{
    font-family:Helvetica,"Helvetica Neue",Arial,sans-serif;
    font-size:24px;
    font-weight:700;
    margin:24px 0 10px;
  }
  .doc h3{
    font-size:18px;
    font-weight:700;
    margin:18px 0 8px;
  }
  .doc p{
    color:#5b5245;
    margin:0 0 12px;
  }
  .doc ul,.doc ol{
    margin:0 0 14px;
    padding-left:20px;
    color:#5b5245;
  }
  .doc li{
    margin-bottom:6px;
  }
  .doc table{
    width:100%;
    border-collapse:collapse;
    font-size:14px;
    margin-block:12px 16px;
  }
  .doc th,.doc td{
    padding:8px 10px;
    border:1px solid var(--line);
    text-align:left;
  }
  .doc th{
    background:var(--paper);
  }
  .doc code{
    font-family:Inter,Arial,sans-serif;
    background:var(--paper);
    border:1px solid var(--line);
    padding:2px 6px;
    border-radius:6px;
    font-size:14px;
  }
  .planner-section{
    background:#fff;
    border-bottom:1px solid var(--line);
  }
  .planner-heading{
    max-width:720px;
    margin-bottom:26px;
  }
  .planner-layout{
    display:grid;
    grid-template-columns:320px minmax(0,1fr);
    gap:24px;
    align-items:start;
  }
  .planner-settings{
    position:sticky;
    top:16px;
  }
  .planner-settings form{
    display:grid;
    gap:12px;
  }
  .planner-settings .field input,.planner-settings .field select{
    background:#fff;
  }
  .planner-save-note{
    min-height:20px;
    margin-top:12px;
    font-size:13px;
    color:#5b5245;
  }
  .planner-toolbar{
    display:flex;
    flex-wrap:wrap;
    gap:8px;
    margin-bottom:14px;
  }
  .planner-toolbar .btn{
    padding:10px 14px;
    font-size:13px;
  }
  .planner-summary{
    padding:14px 16px;
    margin-bottom:14px;
    border:1px solid var(--line);
    border-radius:12px;
    background:var(--paper);
    color:#5b5245;
    font-size:14px;
  }
  .planner-summary strong{
    color:var(--ink);
  }
  .planner-empty{
    padding:28px;
    border:1px dashed var(--line);
    border-radius:var(--radius);
    color:#5b5245;
    background:var(--paper);
  }
  .planner-week{
    margin-bottom:12px;
    border:1px solid var(--line);
    border-radius:12px;
    background:#fff;
    overflow:hidden;
  }
  .planner-week>summary{
    display:flex;
    align-items:center;
    gap:10px;
    padding:14px 16px;
    cursor:pointer;
    font-weight:700;
    background:var(--paper);
  }
  .planner-week>summary span:last-child{
    margin-left:auto;
    color:#5b5245;
    font-size:12px;
    font-weight:500;
  }
  .planner-items{
    padding:0 16px 16px;
  }
  .plan-item{
    display:grid;
    grid-template-columns:repeat(2,minmax(0,1fr));
    gap:10px;
    padding:16px 0;
    border-top:1px solid var(--line);
  }
  .plan-item-head{
    grid-column:1 / -1;
    display:flex;
    align-items:center;
    gap:8px;
    font-size:13px;
  }
  .plan-item-head .chip{
    font-size:11px;
    font-weight:600;
  }
  .plan-item .field label{
    font-size:11px;
    letter-spacing:.06em;
    text-transform:uppercase;
  }
  .plan-item .field input,.plan-item .field select{
    min-height:42px;
    padding:9px 10px;
    background:#fff;
    font-size:14px;
  }
  .demo-app{
    display:grid;
    grid-template-columns:220px minmax(0,1fr);
    overflow:hidden;
    border:1px solid var(--line);
    border-radius:var(--radius);
    background:#fff;
  }
  .demo-side{
    padding:18px;
    background:var(--dark);
    color:var(--paper);
  }
  .demo-kicker{
    margin-bottom:14px;
    color:#c9c1b5;
    font-size:11px;
    font-weight:700;
    letter-spacing:.08em;
    text-transform:uppercase;
  }
  .demo-nav{
    display:grid;
    gap:6px;
  }
  .demo-nav button{
    min-height:42px;
    padding:10px 12px;
    border:1px solid transparent;
    border-radius:8px;
    background:transparent;
    color:var(--paper);
    text-align:left;
    font-size:14px;
  }
  .demo-nav button.active{
    border-color:rgba(255,255,255,.18);
    background:rgba(255,255,255,.08);
  }
  .demo-nav button:hover{
    background:rgba(255,255,255,.08);
  }
  .demo-tasks{
    display:grid;
    gap:9px;
    margin-top:22px;
    padding-top:18px;
    border-top:1px solid rgba(255,255,255,.14);
    color:#c9c1b5;
    font-size:12px;
  }
  .demo-task{
    display:flex;
    gap:8px;
    align-items:center;
  }
  .demo-task i{
    display:inline-grid;
    place-items:center;
    width:18px;
    height:18px;
    flex:none;
    border:1px solid rgba(255,255,255,.28);
    border-radius:50%;
    font-style:normal;
    font-size:11px;
  }
  .demo-task.done{
    color:var(--paper);
  }
  .demo-task.done i{
    border-color:var(--accent);
    background:var(--accent);
    color:#fff;
  }
  .demo-main{
    min-width:0;
    padding:24px;
  }
  .demo-tabs{
    display:none;
    gap:8px;
    margin-bottom:16px;
    overflow-x:auto;
  }
  .demo-tabs button{
    flex:none;
    padding:9px 12px;
    border:1px solid var(--line);
    border-radius:999px;
    background:#fff;
    color:var(--ink);
  }
  .demo-tabs button.active{
    background:var(--ink);
    color:var(--paper);
  }
  .demo-piece-head{
    display:flex;
    align-items:flex-start;
    gap:14px;
    margin-bottom:18px;
  }
  .demo-piece-head h2{
    margin-bottom:5px;
    font-family:var(--display);
    font-size:26px;
  }
  .demo-piece-head p{
    color:#5b5245;
    font-size:14px;
  }
  .demo-piece-head .sp{
    flex:1;
  }
  .demo-toolbar{
    display:flex;
    flex-wrap:wrap;
    gap:8px;
    margin:12px 0;
  }
  .demo-toolbar .btn{
    padding:9px 13px;
    font-size:13px;
  }
  .demo-script{
    min-height:260px;
    padding:22px;
    border:1px solid var(--line);
    border-radius:12px;
    background:var(--paper);
    white-space:pre-wrap;
    line-height:1.65;
  }
  .demo-script[contenteditable="true"]:focus{
    outline:2px solid var(--accent);
    outline-offset:2px;
  }
  .demo-bullets{
    padding-left:20px;
  }
  .demo-bullets li{
    margin-bottom:12px;
  }
  .demo-notice{
    margin:12px 0;
    padding:12px 14px;
    border:1px solid var(--line);
    border-radius:10px;
    background:var(--paper);
    color:#5b5245;
    font-size:13px;
  }
  .teleprompter{
    height:430px;
    overflow-y:auto;
    padding:34px;
    border-radius:12px;
    background:var(--dark);
    color:var(--paper);
    font-size:28px;
    line-height:1.55;
    white-space:pre-wrap;
  }
  .teleprompter.light{
    background:var(--paper);
    color:var(--ink);
    border:1px solid var(--line);
  }
  .demo-calendar{
    display:grid;
    grid-template-columns:repeat(4,minmax(0,1fr));
    gap:10px;
  }
  .demo-day{
    min-height:128px;
    padding:12px;
    border:1px solid var(--line);
    border-radius:10px;
    background:#fff;
    color:var(--ink);
    text-align:left;
  }
  .demo-day.selected{
    outline:2px solid var(--accent);
    outline-offset:1px;
  }
  .demo-day small{
    display:block;
    margin-bottom:8px;
    color:#5b5245;
  }
  .demo-day strong{
    display:block;
    margin-bottom:10px;
    font-size:14px;
  }
  .demo-day .chip{
    font-size:11px;
  }
  .demo-metric-grid{
    display:grid;
    grid-template-columns:repeat(3,minmax(0,1fr));
    gap:10px;
    margin:14px 0;
  }
  .demo-metric{
    padding:14px;
    border:1px solid var(--line);
    border-radius:10px;
    background:var(--paper);
  }
  .demo-metric b{
    display:block;
    font-size:22px;
    font-variant-numeric:tabular-nums;
  }
  .demo-metric span{
    color:#5b5245;
    font-size:12px;
  }
  .demo-form-grid{
    display:grid;
    grid-template-columns:repeat(2,minmax(0,1fr));
    gap:12px;
  }
  .demo-form-grid .wide{
    grid-column:1 / -1;
  }
  .demo-link{
    padding:14px;
    border:1px solid var(--line);
    border-radius:10px;
    background:var(--paper);
    overflow-wrap:anywhere;
    font-size:13px;
  }
  .demo-chain{
    display:grid;
    grid-template-columns:repeat(4,minmax(0,1fr));
    gap:10px;
    margin-top:16px;
  }
  .demo-chain div{
    padding:12px;
    border:1px solid var(--line);
    border-radius:10px;
    text-align:center;
    font-size:13px;
  }
  @media (max-width:900px){
    .demo-app{grid-template-columns:1fr;}
    .demo-side{display:none;}
    .demo-tabs{display:flex;}
    .demo-main{padding:18px;}
    .demo-calendar{grid-template-columns:repeat(2,minmax(0,1fr));}
  }
  @media (max-width:600px){
    .demo-main{padding:14px;}
    .demo-piece-head{display:block;}
    .demo-metric-grid,.demo-form-grid,.demo-chain{grid-template-columns:1fr;}
    .demo-calendar{grid-template-columns:1fr;}
    .teleprompter{height:380px;padding:24px;font-size:24px;}
  }
  .btn.sec{
    border:1.5px solid var(--ink);
    background:#fff;
    color:var(--ink);
  }
  .btn.sec:hover{
    background:var(--paper);
    filter:none;
  }
  .btn.mini{
    padding:8px 13px;
    font-size:13px;
  }
  .demo-section{
    background:#fff;
    border-bottom:1px solid var(--line);
  }
  .demo-app button{
    font-family:inherit;
    cursor:pointer;
  }
  .demo-today{
    display:grid;
    grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);
    gap:18px;
    align-items:start;
  }
  .demo-main h3{
    margin:20px 0 8px;
    color:#5b5245;
    font-size:12px;
    letter-spacing:.07em;
    text-transform:uppercase;
  }
  .demo-hook{
    margin:4px 0 0;
    font-family:var(--display);
    font-size:25px;
    line-height:1.25;
  }
  .demo-row{
    display:flex;
    width:100%;
    align-items:center;
    gap:10px;
    margin-bottom:8px;
    padding:11px 12px;
    border:1px solid var(--line);
    border-radius:10px;
    background:#fff;
    color:var(--ink);
    text-align:left;
  }
  .demo-row.selected{
    outline:2px solid var(--accent);
    outline-offset:1px;
  }
  .demo-row small,.demo-row strong{
    display:block;
  }
  .demo-row small{
    color:#5b5245;
  }
  .demo-row strong{
    font-size:14px;
  }
  .demo-row .chip{
    flex:none;
  }
  .demo-seg{
    display:inline-flex;
    gap:4px;
    margin-bottom:12px;
    padding:4px;
    border:1px solid var(--line);
    border-radius:999px;
    background:var(--paper);
  }
  .demo-seg button{
    padding:8px 16px;
    border:0;
    border-radius:999px;
    background:transparent;
    color:var(--ink);
    font-size:14px;
    font-weight:600;
  }
  .demo-seg button.active{
    background:var(--ink);
    color:var(--paper);
  }
  .demo-card{
    margin-bottom:14px;
    padding:18px;
    border:1px solid var(--line);
    border-radius:12px;
    background:var(--paper);
  }
  .demo-card h3{
    margin-top:0 !important;
    color:var(--ink) !important;
    font-size:16px !important;
    letter-spacing:0 !important;
    text-transform:none !important;
  }
  .demo-chip{
    align-self:center;
    white-space:nowrap;
  }
  .demo-toolbar .note{
    margin:0;
    align-self:center;
  }
  .demo-tasks p{
    margin:0;
    color:var(--paper);
    font-size:13px;
  }
  .demo-progress-line{
    margin:0 0 10px;
    color:#5b5245;
    font-size:13px;
    font-weight:600;
  }
  .demo-form-card{
    margin-top:18px;
  }
  .demo-form-card .demo-toolbar{
    margin-bottom:0;
  }
  .demo-keyword{
    margin:0 0 12px;
    font-size:15px;
  }
  .demo-keyword code{
    padding:3px 8px;
    border-radius:6px;
    background:var(--dark);
    color:var(--paper);
    font-size:14px;
    letter-spacing:.04em;
  }
  @media (max-width:600px){
    .demo-today{grid-template-columns:1fr;}
  }
  .pb-section{
    background:#fff;
    border-bottom:1px solid var(--line);
  }
  .pb-layout{
    display:grid;
    grid-template-columns:320px minmax(0,1fr);
    gap:24px;
    align-items:start;
  }
  .pb-brief{
    position:sticky;
    top:16px;
  }
  .pb-brief form{
    display:grid;
    gap:12px;
  }
  .pb-brief .field input,.pb-brief .field select,.pb-brief .field textarea{
    background:#fff;
  }
  .pb-brief label small{
    font-weight:400;
    color:#5b5245;
  }
  .pb-summary{
    display:flex;
    flex-wrap:wrap;
    gap:8px;
    margin-bottom:12px;
  }
  .pb-grid{
    display:grid;
    grid-template-columns:repeat(3,minmax(0,1fr));
    gap:14px;
  }
  .pb-card{
    margin-bottom:14px;
    padding:16px;
    border:1px solid var(--line);
    border-radius:12px;
    background:var(--paper);
  }
  .pb-card h3{
    margin:0 0 10px;
    color:var(--ink);
    font-family:var(--display);
    font-size:18px;
  }
  .pb-edit{
    padding:8px 10px;
    border:1px dashed transparent;
    border-radius:8px;
    font-size:15px;
    line-height:1.5;
    white-space:pre-wrap;
    overflow-wrap:anywhere;
  }
  .pb-edit:hover{
    border-color:var(--line);
  }
  .pb-edit[contenteditable="true"]:focus{
    outline:2px solid var(--accent);
    outline-offset:1px;
    border-color:transparent;
    background:#fff;
  }
  .pb-item{
    display:flex;
    align-items:flex-start;
    gap:8px;
    margin-bottom:4px;
  }
  .pb-item i{
    min-width:16px;
    padding-top:10px;
    color:#5b5245;
    font-style:normal;
    font-size:13px;
    font-variant-numeric:tabular-nums;
  }
  .pb-item .pb-edit{
    flex:1;
    min-width:0;
  }
  .pb-script{
    margin-bottom:12px;
    padding:0 18px;
    border:1px solid var(--line);
    border-radius:12px;
    background:#fff;
  }
  .pb-script>summary{
    display:flex;
    align-items:center;
    gap:10px;
    padding:14px 0;
    cursor:pointer;
    list-style:none;
  }
  .pb-script>summary::-webkit-details-marker{
    display:none;
  }
  .pb-script>summary::before{
    content:'+';
    flex:none;
    width:22px;
    color:#5b5245;
    font-size:20px;
    line-height:1;
    text-align:center;
  }
  .pb-script[open]>summary::before{
    content:'−';
  }
  .pb-script>summary .chip{
    flex:none;
  }
  .pb-script>summary strong{
    font-size:15px;
  }
  .pb-field{
    margin-bottom:10px;
  }
  .pb-field>span{
    display:block;
    margin-bottom:4px;
    color:#5b5245;
    font-size:12px;
    font-weight:700;
    letter-spacing:.06em;
    text-transform:uppercase;
  }
  .pb-script-bar{
    display:flex;
    flex-wrap:wrap;
    gap:8px;
    padding-bottom:16px;
  }
  .pb-next{
    padding:18px;
    border:1px solid var(--line);
    border-radius:12px;
    background:var(--paper);
  }
  .pb-next p{
    margin:0 0 12px;
    font-size:15px;
    line-height:1.6;
  }
  @media (max-width:980px){
    .pb-layout{grid-template-columns:1fr;}
    .pb-brief{position:static;}
    .pb-grid{grid-template-columns:1fr;}
  }
  .analyzer-section{
    background:#fff;
    border-bottom:1px solid var(--line);
  }
  .analyzer-actions{
    display:flex;
    flex-wrap:wrap;
    gap:10px;
    margin-bottom:16px;
  }
  .analyzer-import{
    margin-bottom:18px;
  }
  .analyzer-import textarea{
    width:100%;
    min-height:112px;
    margin-top:10px;
    padding:12px;
    border:1.5px solid var(--line);
    border-radius:10px;
    background:var(--paper);
    font:13px/1.5 Inter,Arial,sans-serif;
    resize:vertical;
  }
  .analyzer-import details{
    margin-top:10px;
    color:#5b5245;
    font-size:13px;
  }
  .analyzer-import code{
    overflow-wrap:anywhere;
  }
  .perf-item{
    margin-bottom:12px;
    border:1px solid var(--line);
    border-radius:12px;
    background:#fff;
    overflow:hidden;
  }
  .perf-item>summary{
    display:flex;
    align-items:center;
    gap:10px;
    padding:14px 16px;
    cursor:pointer;
    background:var(--paper);
  }
  .perf-item>summary strong{
    overflow:hidden;
    text-overflow:ellipsis;
    white-space:nowrap;
  }
  .perf-score{
    margin-left:auto;
    flex:none;
    font-variant-numeric:tabular-nums;
  }
  .perf-fields{
    display:grid;
    grid-template-columns:repeat(4,minmax(0,1fr));
    gap:12px;
    padding:16px;
  }
  .perf-fields .wide{
    grid-column:span 2;
  }
  .perf-fields .field input,.perf-fields .field select{
    padding:10px 11px;
    background:#fff;
    font-size:14px;
  }
  .perf-delete{
    grid-column:1 / -1;
    justify-self:start;
  }
  .perf-report{
    margin-top:24px;
  }
  .perf-summary-grid{
    display:grid;
    grid-template-columns:repeat(4,minmax(0,1fr));
    gap:12px;
    margin-bottom:18px;
  }
  .perf-stat{
    padding:16px;
    border:1px solid var(--line);
    border-radius:12px;
    background:var(--paper);
  }
  .perf-stat b{
    display:block;
    margin-bottom:4px;
    font-size:24px;
    font-variant-numeric:tabular-nums;
  }
  .perf-stat span{
    color:#5b5245;
    font-size:13px;
  }
  .perf-recommendations{
    display:grid;
    grid-template-columns:repeat(3,minmax(0,1fr));
    gap:12px;
    margin-bottom:18px;
  }
  .perf-recommendation{
    padding:16px;
    border:1px solid var(--line);
    border-radius:12px;
    background:#fff;
  }
  .perf-recommendation h3{
    margin-bottom:8px;
    font-size:16px;
  }
  .perf-recommendation p{
    color:#5b5245;
    font-size:14px;
  }
  .perf-table-wrap{
    overflow-x:auto;
    border:1px solid var(--line);
    border-radius:12px;
  }
  .perf-table{
    width:100%;
    min-width:760px;
    border-collapse:collapse;
    font-size:13px;
  }
  .perf-table th,.perf-table td{
    padding:10px 12px;
    border-bottom:1px solid var(--line);
    text-align:left;
    vertical-align:top;
  }
  .perf-table th{
    background:var(--paper);
    font-size:11px;
    letter-spacing:.06em;
    text-transform:uppercase;
  }
  .perf-table tr:last-child td{
    border-bottom:0;
  }
  .perf-bar{
    display:block;
    width:90px;
    height:7px;
    margin-top:5px;
    border-radius:999px;
    background:var(--line);
    overflow:hidden;
  }
  .perf-bar b{
    display:block;
    height:100%;
    background:var(--accent);
  }
  @media (max-width:1180px){
    .planner-layout{grid-template-columns:1fr;}
    .planner-settings{position:static;}
    .planner-settings form{grid-template-columns:repeat(2,minmax(0,1fr));}
    .planner-settings .form-actions{grid-column:1 / -1;}
    .plan-item{grid-template-columns:repeat(3,minmax(0,1fr));}
    .perf-fields{grid-template-columns:repeat(2,minmax(0,1fr));}
    .perf-summary-grid{grid-template-columns:repeat(2,minmax(0,1fr));}
    .perf-recommendations{grid-template-columns:1fr;}
  }
  @media (max-width:600px){
    .planner-settings form{grid-template-columns:1fr;}
    .plan-item{grid-template-columns:1fr;}
    .planner-toolbar .btn{flex:1 1 140px;}
    .perf-fields,.perf-summary-grid{grid-template-columns:1fr;}
    .perf-fields .wide{grid-column:1;}
    .perf-item>summary{align-items:flex-start;}
  }
  @media (max-width:900px){
    .hero-grid{
      grid-template-columns:1fr;
    }
    .grid-3,.grid-2{
      grid-template-columns:1fr;
    }
    h1.hero-title{
      font-size:34px;
    }
    .form-grid{
      grid-template-columns:1fr;
    }
    .result-bar{
      grid-template-columns:130px 1fr 40px;
    }
  }
  @media (max-width:520px){
    .panel,.card,.form-card{
      padding:16px;
    }
    .thank-you{
      padding:20px;
    }
    .doc{
      padding:18px;
    }
    header.top .cta{
      padding:10px 12px;
      font-size:14px;
    }
    h1.hero-title{
      font-size:30px;
    }
    .cta.primary,.cta.accent,.cta.ghost{
      padding-inline:16px;
    }
    .doc .weekly-template thead{
      display:none;
    }
    .doc .weekly-template,.doc .weekly-template tbody{
      display:block;
    }
    .doc .weekly-template tr{
      display:grid;
      grid-template-columns:repeat(2,minmax(0,1fr));
      margin-bottom:10px;
      border:1px solid var(--line);
      border-radius:10px;
      overflow:hidden;
    }
    .doc .weekly-template td{
      min-width:0;
      border:0;
      border-bottom:1px solid var(--line);
      overflow-wrap:anywhere;
    }
    .doc .weekly-template td:nth-child(odd){
      border-right:1px solid var(--line);
    }
    .doc .weekly-template td:nth-last-child(-n+2){
      border-bottom:0;
    }
    .doc .weekly-template td::before{
      content:attr(data-label);
      display:block;
      margin-bottom:2px;
      color:#5b5245;
      font-size:12px;
      font-weight:700;
    }
  }
  .library{padding-block:clamp(28px,5vw,64px) 72px}
  .library h1{font-size:clamp(34px,6.2vw,80px);line-height:1.1;letter-spacing:-.045em;margin-bottom:.6em}
  .resource-list{border-top:2px solid currentColor}
  .resource-list a{display:grid;grid-template-columns:20% 1fr auto;align-items:center;gap:12px;padding:20px 4px;border-bottom:1px solid #41332640;text-decoration:none}
  .resource-kind{font-size:12px;letter-spacing:.06em;text-transform:uppercase;font-weight:600;font-variant-numeric:tabular-nums}
  .resource-list strong{font-size:clamp(19px,2.1vw,25px);font-weight:600;letter-spacing:-.035em;line-height:1.2}
  .resource-detail{display:block;color:#62584b;line-height:1.45;font-size:15px;margin-top:4px}
  .resource-arrow{font-size:26px;transition:transform .24s cubic-bezier(.2,.8,.2,1)}
  .resource-list a:is(:hover,:focus-visible) strong{text-decoration:underline;text-underline-offset:.18em;text-decoration-thickness:1px}
  .resource-list a:is(:hover,:focus-visible) .resource-arrow{transform:translateX(4px)}
  @media(max-width:760px){
    .resource-list a{grid-template-columns:minmax(0,1fr) auto;gap:5px 12px}
    .resource-arrow{grid-column:2;grid-row:1/3}
    .resource-kind{font-size:11px}
  }
  @media(max-width:400px){
    header.top .cta{font-size:12px;padding:10px}
    header.top .brand span{display:none}
  }
  /* Titulares y descripciones en Helvetica. Bodoni solo en h3. */
  body, h1, h2, p, .hero-sub, .block-sub, .thank-you h1,
  h1.hero-title, .block-title, .quiz-question h2, .quiz-result h2,
  .doc h2, .card h3 {
    font-family:Helvetica, "Helvetica Neue", Arial, sans-serif;
  }
  h3, .card h3, .doc h3 { font-family:var(--display); }
  /* Shared funnel: quiet canvas, editorial hierarchy and tactile controls. */
  body,button,input,textarea,select{font-family:Helvetica,"Helvetica Neue",Arial,sans-serif}
  section.hero{padding-block:clamp(36px,7vw,88px)}
  .hero-grid{gap:clamp(28px,5vw,68px)}
  h1.hero-title{letter-spacing:-.045em;line-height:1.04}
  .hero-sub{max-width:48ch;line-height:1.55}
  section.block{padding-block:clamp(32px,5vw,64px)}
  .block-title{font-size:clamp(27px,3.8vw,40px);letter-spacing:-.04em;line-height:1.15}
  .panel,.thank-you{background:transparent;border:0;border-top:1px solid var(--ink);border-radius:0;padding:24px 0}
  .card{background:transparent;border:0;border-top:1px solid #c9c0b1;border-radius:0;padding:24px 0}
  .grid-2,.grid-3{column-gap:clamp(20px,4vw,48px)}
  .form-card,.doc{background:#fffcf5;border:1px solid #d6ccba;border-radius:16px;padding:clamp(20px,3vw,34px)}
  .tag{background:transparent;border-color:#c9c0b1}
  .cta{min-height:44px;justify-content:center;transition:background .2s,color .2s,transform .15s}
  .cta:active{transform:scale(.98)}
  .cta:focus-visible,button:focus-visible,summary:focus-visible,a:focus-visible{outline:2px solid #8a6408;outline-offset:4px}
  .field input,.field select{min-height:48px}
  .field input,.field select,.field textarea{border-color:#bcb4a6}
  .preview-panel{background:var(--ink);color:var(--paper);border:0;border-radius:16px;padding:clamp(24px,4vw,38px);scroll-margin-top:24px}
  .preview-panel .panel-title{font-size:clamp(24px,3vw,34px);line-height:1.12;letter-spacing:-.03em}
  .preview-panel ol{padding:0;margin:20px 0;list-style:none}
  .preview-panel li{display:grid;grid-template-columns:30px 1fr;gap:12px;padding:14px 0;border-top:1px solid #f8f4e944}
  .preview-panel li span{color:#e0bb70;font-variant-numeric:tabular-nums;font-size:13px}
  .preview-panel li b{font-size:17px;font-weight:600;line-height:1.35}
  .preview-panel li small{display:block;color:#e3d9c9;margin-top:3px;font-size:14px;line-height:1.45}
  .preview-panel .preview-note{font-size:13px;color:#e3d9c9;margin:0}
  .quiz-result{background:transparent;border:0;padding:0}
  .diagnostic .quiz-answers button{display:flex;align-items:center;text-align:left;color:var(--ink)}
  .diagnostic .quiz-answers button::before{flex:none}
  .diagnostic .quiz-answers button.selected{color:var(--paper)}
  @media(min-width:761px){.diagnostic .quiz-question h2{min-height:2.24em}}
  @media(max-width:760px){.hero-grid{gap:28px}.diagnostic .quiz-question h2{min-height:3.36em}}
  .diagnostic-nav{padding:20px max(20px,calc((100vw - 1080px)/2));border-bottom:1px solid #e4e0d8}
  .diagnostic{background:#F8F4E9;min-height:calc(100dvh - 80px);display:flex;align-items:center;padding:32px 20px}
  .diagnostic .quiz-wrap{width:100%;max-width:680px}
  .diagnostic-intro{font:600 16px Helvetica,"Helvetica Neue",Arial,sans-serif;letter-spacing:0;margin-bottom:24px}
  .diagnostic-progress{display:flex;align-items:center;gap:18px;margin-bottom:32px}
  .diagnostic-meter svg g path:nth-child(2){transform-box:view-box;transform-origin:118px 152px;transform:rotate(var(--needle,-180deg));transition:transform .35s ease}
  .diagnostic-meter svg{width:46px;height:auto;display:block}
  .diagnostic-track{flex:1;min-width:0}
  .diagnostic-segments{display:flex;gap:5px}
  .diagnostic-segments i{flex:1;height:5px;border-radius:4px;background:#E4E0D8;transition:background .35s ease}
  .diagnostic-segments .done{background:#413326}
  .diagnostic-segments .active{background:#B8860B}
  .diagnostic-track p{font-size:13px;margin:6px 0 0}
  .diagnostic .quiz-question{padding:0;border:0;background:transparent}
  .diagnostic .quiz-question h2{font:600 clamp(30px,5vw,44px)/1.12 Helvetica,"Helvetica Neue",Arial,sans-serif;letter-spacing:-.035em;margin-bottom:24px}
  .diagnostic .quiz-answers button{min-height:64px;border-radius:16px;background:transparent;border:1px solid #bcb4a6;font:18px Helvetica,"Helvetica Neue",Arial,sans-serif;padding:14px 18px;transition:background .25s,transform .15s,color .25s}
  .diagnostic .quiz-answers button::before{content:"";display:inline-block;width:20px;height:20px;border:1.5px solid currentColor;border-radius:50%;vertical-align:middle;margin-right:14px}
  .diagnostic .quiz-answers button:active{transform:scale(.98)}
  .diagnostic .quiz-answers button.selected{background:#413326;color:#F8F4E9}
  .diagnostic .quiz-answers button.selected::before{background:#F8F4E9;box-shadow:inset 0 0 0 4px #413326}
  .diagnostic-results .result-bar{padding:10px 0;border-bottom:1px solid #E4E0D8}
  .diagnostic-results .result-bar i{background:#E4E0D8;border-radius:4px}
  .diagnostic-results .result-bar b{background:#413326;border-radius:4px;transition:width .35s ease}
  .quiz-back{margin-top:16px;background:none;border:0;text-decoration:underline;padding:8px 0}
  .quiz-help{margin-top:20px;font-size:14px;color:#62584b}
  .quiz-help summary{cursor:pointer}
  @media(prefers-reduced-motion:no-preference){
    .diagnostic .quiz-question h2,.diagnostic .quiz-answers{animation:quiz-enter .25s ease both}
    @keyframes quiz-enter{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
  }
  @media print{
    header.top,footer.bottom,.no-print{display:none !important;}
    body,section.hero{background:#fff;}
    section.hero{padding:0;border:0;}
    .thank-you,.doc{max-width:none;border:0;padding:0;}
    body:has(#planificador) main>section:not(#planificador){display:none !important;}
    #planificador{padding:0;border:0;}
    #planificador .planner-layout{display:block;}
    #planificador .planner-week{break-inside:avoid;}
    #planificador .planner-week>summary{display:flex;}
    #planificador .planner-week:not([open])>.planner-items{display:block;}
    #planificador .plan-item{grid-template-columns:repeat(3,minmax(0,1fr));break-inside:avoid;}
    body:has(#analizador) main>section:not(#analizador){display:none !important;}
    #analizador{padding:0;border:0;}
    #analizador .perf-report{margin-top:0;}
    #analizador .perf-table-wrap{overflow:visible;}
    #analizador .perf-table{min-width:0;font-size:11px;}
    body:has(#borrador #pbDraft:not([hidden])) main>section:not(#borrador){display:none !important;}
    #borrador{padding:0;border:0;}
    #borrador .pb-layout{display:block;}
    #borrador .planner-heading{margin-bottom:14px;}
    #borrador .pb-edit{border:0;padding:0;}
    #borrador .pb-item{gap:8px;margin-bottom:2px;}
    #borrador .pb-item i{min-width:18px;padding-top:0;}
    #borrador .pb-card,#borrador .pb-script{break-inside:avoid;border:0;padding:0;}
    #borrador .pb-script>summary{display:none;}
    #borrador .pb-script .pb-body{display:block;}
  }
  @media (prefers-reduced-motion: reduce){
    *{animation:none !important;transition:none !important;}
  }
`;

function funnelHead(title, desc, opts = {}) {
  const robots = opts.robots || "noindex,follow";
  const css = BRAND_CSS + FUNNEL_CSS;
  return `<!doctype html>
<html lang="es" data-zcode-design>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#F8F4E9">
<meta name="robots" content="${robots}">
<title>${title}</title>
<script>
(function(){
  try {
    var keys = ['utm_source','utm_medium','utm_campaign','utm_content'];
    var url = new URL(location.href);
    var incoming = keys.some(function(k){ return url.searchParams.has(k); });
    var stored = {};
    if (!incoming) stored = JSON.parse(sessionStorage.getItem('cf_funnel_utm') || '{}');
    if (incoming) {
      keys.forEach(function(k){ stored[k] = (url.searchParams.get(k) || '').slice(0, 60); });
      sessionStorage.setItem('cf_funnel_utm', JSON.stringify(stored));
    } else {
      keys.forEach(function(k){ if (stored[k]) url.searchParams.set(k, stored[k]); });
      if (url.href !== location.href) history.replaceState(history.state, '', url.href);
    }
  } catch (_) { /* la navegación y los formularios siguen funcionando sin almacenamiento */ }
})();
</script>
${desc ? `<meta name="description" content="${desc}">` : ""}
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;0,6..96,500;0,6..96,700;1,6..96,500;1,6..96,700&family=Inter:wght@400;500;600;700;800&display=swap">
<style>${css}</style>
</head><body>`;
}

function nav(ctaHref, ctaLabel) {
  return `<header class="top">
    <div class="shell row">
      <a class="brand" href="/" aria-label="content.fuel inicio">${LOGO_SVG}<span>content.fuel</span></a>
      <span class="sp"></span>
      <a class="cta primary" href="${ctaHref || "/vsl/demo"}">${ctaLabel || "Ver la demo"}</a>
    </div>
  </header>`;
}

function footer() {
  return `<footer class="bottom">
    <div class="shell row">
      <p>content.fuel · dato y performance del orgánico. <a href="/privacidad">privacidad</a> · <a href="/terminos">términos</a> · <a href="/recursos">recursos gratuitos</a></p>
    </div>
  </footer>`;
}

function videoPlaceholder(slug, label, note) {
  const previews = {
    sistema: ["De la idea al contacto", [["Investiga", "Encuentra preguntas reales antes de escribir."], ["Produce", "Graba con un guion y un objetivo por pieza."], ["Mide", "Conecta cada publicación con su respuesta."]]],
    demo: ["Así funciona una quincena", [["Días 1–7 · Graba", "Abre el guion, prepara la toma y sube el material."], ["Días 8–14 · Editamos", "Revisión humana y piezas listas para publicar."], ["Día 15 · Planificamos", "Calendario cerrado y seguimiento por pieza."]]],
    rendimiento: ["De la métrica a la decisión", [["Atención", "La retención revela dónde pierdes a la audiencia."], ["Interés", "Guardados y compartidos indican utilidad."], ["Acción", "Keywords y UTMs relacionan las consultas con su origen."]]],
    llamada: ["Tus 30 minutos", [["Contexto", "Revisamos tu marca y tu contenido actual."], ["Prioridad", "Identificamos por dónde empezar a desbloquear el sistema."], ["Siguiente paso", "Si encaja, acordamos qué delegar y cómo arrancar."]]]
  };
  const [title, parts] = previews[slug] || [label, []];
  return `<div class="preview-panel" id="video">
    <div class="panel-title">${title}</div>
    <ol>${parts.map(([heading, detail], i) => `<li><span>0${i + 1}</span><div><b>${heading}</b><small>${detail}</small></div></li>`).join("")}</ol>
    <p class="preview-note">Vista previa escrita · El vídeo todavía está en preparación.</p>
  </div>`;
}

function vslSistema() {
  const steps = [
    ["1. Investigar el nicho", "Detectamos referentes, preguntas y piezas top de tu nicho. El mes empieza con evidencia, no con una página en blanco."],
    ["2. Guionizar", "Convertimos ese análisis en guiones palabra por palabra, con tu voz y revisión humana antes de grabar."],
    ["3. Editar", "Damos ritmo, subtítulos y B-roll a la toma. La edición es un servicio humano, no un botón automático."],
    ["4. Calendarizar", "Ordenamos las piezas en el ciclo 7/7/1 para que sepas qué grabar, qué se edita y qué sale cada día."],
    ["5. Publicar", "Publicamos desde el calendario y actualizamos el estado solo cuando la pieza sale de verdad."],
    ["6. Medir performance", "Leemos retención, alcance e interacción por pieza y quincena para ver qué sostiene atención y acción."],
    ["7. Atribuir", "Unimos keyword, DM, landing y lead con UTM para saber qué vídeo trajo cada contacto."]
  ];
  return `${funnelHead("El sistema que convierte tu orgánico en contactos reales", "Dato de IG, TikTok y YouTube → guiones con tu voz → publicación → atribución.", { robots: "noindex,follow" })}
${nav("/vsl/demo", "Ver la demo")}
<main>
  <section class="hero">
    <div class="shell hero-grid">
      <div>
        <h1 class="hero-title">El sistema que convierte tu orgánico en contactos reales</h1>
        <p class="hero-sub">Dato de Instagram, TikTok y YouTube. Guiones con tu voz. Publicación y atribución. Sin lenguaje de agencia.</p>
        <div class="row">
          <a class="cta accent" href="#video">Explorar el método</a>
          <a class="cta ghost" href="/vsl/demo">Ver el portal</a>
        </div>
        <div class="hero-tags">
          <span class="tag">${ico("grafico", 14)} dato real</span>
          <span class="tag">${ico("usuario", 14)} guion humano</span>
          <span class="tag">${ico("calendario", 14)} publicación</span>
          <span class="tag">${ico("enlace", 14)} atribución</span>
        </div>
      </div>
      ${videoPlaceholder("sistema", "VSL sistema", "Explica el sistema completo en 60-90 s.")}
    </div>
  </section>

  <section class="block">
    <div class="shell">
      <h2 class="block-title">Los 7 eslabones</h2>
      <p class="block-sub">No es “hacer más vídeos”. Es una cadena completa, con revisión humana y dato detrás.</p>
      <div class="grid-3">
        ${steps.map(([title, description], i) => `<div class="card"><div class="num">${String(i + 1).padStart(2, "0")}</div><h3>${title}</h3><p>${description}</p></div>`).join("")}
      </div>
    </div>
  </section>

  <section class="block">
    <div class="shell grid-2">
      <div class="card">
        <div class="num">Dato</div>
        <h3>Lo que medimos</h3>
        <p>Vistas, alcance, compartidos, guardados, comentarios, likes y retención proxy por pieza y por quincena. Nada de vanity metrics por gusto.</p>
      </div>
      <div class="card">
        <div class="num">Sistema</div>
        <h3>Lo que cambia el mes siguiente</h3>
        <p>El plan no se inventa: se escribe con lo que funcionó. Más del contenido que retiene y trae contacto, menos de lo que solo gusta.</p>
      </div>
    </div>
  </section>

  <section class="block">
    <div class="shell">
      <h2 class="block-title">Preguntas cortas</h2>
      <div class="accordion">
        <details><summary>¿Sois una agencia?</summary><p>No. Somos un sistema de dato y performance del orgánico, con revisión humana donde toca.</p></details>
        <details><summary>¿La IA escribe sola?</summary><p>No. El motor ayuda, pero la voz y la revisión son humanas. Cada guion pasa por una persona antes de grabar.</p></details>
        <details><summary>¿Cuánto tiempo necesito?</summary><p>Tú grabas 10-20 minutos al día. Investigación, guiones, edición, publicación y medición son nuestro trabajo.</p></details>
        <details><summary>¿Qué pasa si no encaja?</summary><p>Te lo decimos claro. En ese caso te vas con una acción concreta, no con una promesa vacía.</p></details>
      </div>
    </div>
  </section>

  <section class="block">
    <div class="shell grid-2">
      <a class="card" href="/gracias/sistema">
        <div class="num">Siguiente</div>
        <h3>Ver el portal</h3>
        <p>Te enseño el demo del cliente de principio a fin.</p>
      </a>
      <a class="card" href="/diagnostico">
        <div class="num">Diagnóstico</div>
        <h3>¿Cuál es tu eslabón débil?</h3>
        <p>Quiz corto de 7 eslabones, resultado honesto y acción concreta.</p>
      </a>
    </div>
  </section>
</main>
${footer()}
</body></html>`;
}

function vslDemo() {
  const stops = [
    ["Hoy te toca grabar", "Tema, etapa del funnel, hook, notas y guion palabra por palabra con tu voz."],
    ["Estudio y teleprompter", "Edita el guion y léelo con el tamaño, el tema y la velocidad que prefieras."],
    ["Drop", "Suelta el vídeo, el estado pasa a grabado y producción recibe el aviso."],
    ["Calendario", "Ciclo quincenal 7/7/1: días 1-7 grabas, días 8-14 editamos, día 15 planificamos."],
    ["Publicación", "El estado pasa a publicado cuando la pieza sale de verdad. No fingimos."],
    ["Análisis", "Vistas, señales y contactos por pieza, para decidir qué repetir."],
    ["Atribución", "Link con UTM por pieza. Sabes qué vídeo trajo contacto, no solo likes."]
  ];
  return `${funnelHead("Así se ve tu mes por dentro", "Prueba el portal del cliente: guion, teleprompter, drop, calendario, análisis y atribución.", { robots: "noindex,follow" })}
${nav("/diagnostico", "Ver mi eslabón débil")}
<main>
  <section class="hero">
    <div class="shell hero-grid">
      <div>
        <h1 class="hero-title">Así se ve tu mes por dentro</h1>
        <p class="hero-sub">Entra en el portal del cliente y recorre una pieza de principio a fin: guion, teleprompter, drop, calendario, análisis y atribución.</p>
        <div class="row">
          <a class="cta accent" href="#demo">Probar la demo</a>
          <a class="cta ghost" href="#video">Ver explicación</a>
        </div>
        <div class="hero-tags">
          <span class="tag">${ico("play", 14)} demo jugable</span>
          <span class="tag">${ico("calendario", 14)} ciclo 7/7/1</span>
          <span class="tag">${ico("enlace", 14)} atribución</span>
        </div>
      </div>
      ${videoPlaceholder("demo", "VSL demo", "Recorrido real por el portal del cliente: hoy, guion, drop, calendario, publicación, análisis y atribución.")}
    </div>
  </section>

  <section class="block demo-section" id="demo" data-od-id="demo-portal">
    <div class="shell">
      <div class="planner-heading">
        <div class="num">Demo jugable</div>
        <h2 class="block-title">Recorre una pieza de principio a fin</h2>
        <p class="block-sub">Todo es un ejemplo rotulado como sintético: no se publica nada, no se envía nada y no se avisa a nadie. Tu progreso se guarda solo en este navegador.</p>
      </div>
      <div class="demo-app">
        <aside class="demo-side">
          <p class="demo-kicker">Portal del cliente · demo</p>
          <nav class="demo-nav" id="demoNav" aria-label="Vistas de la demo"></nav>
          <div class="demo-tasks" id="demoTasks" aria-live="polite"></div>
        </aside>
        <div class="demo-main">
          <div class="demo-tabs" id="demoTabs"></div>
          <p class="demo-progress-line" id="demoProgressLine" aria-live="polite"></p>
          <p class="msg" id="demoMsg" aria-live="polite"></p>
          <div id="demoView"></div>
        </div>
      </div>
      <div class="planner-toolbar">
        <button class="btn sec" id="demoResetBtn" type="button">Reiniciar demo</button>
      </div>
      <p class="planner-save-note" id="demoSaveNote" aria-live="polite">Progreso guardado solo en este dispositivo.</p>
    </div>
  </section>

  <section class="block">
    <div class="shell">
      <h2 class="block-title">Lo que acabas de recorrer</h2>
      <div class="grid-3">
        ${stops.map(([title, description], i) => `<div class="card"><div class="num">${String(i + 1).padStart(2, "0")}</div><h3>${title}</h3><p>${description}</p></div>`).join("")}
      </div>
    </div>
  </section>

  <section class="block">
    <div class="shell">
      <div class="panel">
        <div class="panel-title">Reglas de la demo</div>
        <p>Usamos una cuenta de ejemplo, rotulada como demo. No mostramos ficha ni métricas de cliente sin permiso explícito. En el portal real, publicación y avisos sí ocurren; aquí se simulan.</p>
      </div>
    </div>
  </section>

  <section class="block">
    <div class="shell grid-2">
      <a class="card" href="/diagnostico">
        <div class="num">Diagnóstico</div>
        <h3>¿Cuál es tu eslabón débil?</h3>
        <p>Quiz corto y resultado honesto.</p>
      </a>
      <a class="card" href="/gracias/demo">
        <div class="num">Siguiente</div>
        <h3>Agendar llamada</h3>
        <p>30 minutos, tu caso concreto y precio sin esconderlo.</p>
      </a>
    </div>
  </section>
</main>
${footer()}
<script>${demoRuntime()}</script>
<script>
(function(){
  var app = document.getElementById('demo');
  if (!app) return;
  var storageKey = 'cf_demo_v1';
  var state = demoInitialState();
  var navEl = document.getElementById('demoNav');
  var tabsEl = document.getElementById('demoTabs');
  var tasksEl = document.getElementById('demoTasks');
  var progressEl = document.getElementById('demoProgressLine');
  var viewEl = document.getElementById('demoView');
  var msgEl = document.getElementById('demoMsg');
  var noteEl = document.getElementById('demoSaveNote');
  var views = [['hoy','Hoy'],['estudio','Estudio'],['calendario','Calendario'],['analisis','Análisis'],['atribucion','Atribución']];
  var taskLabels = ['Ajusta el guion a tu voz','Marca el drop','Publícala en la demo','Copia su enlace con UTM'];
  var taskKeys = ['edited','recorded','published','linked'];
  var advanceMessages = { grabado:'Drop simulado: la pieza pasa a grabado y producción recibe el aviso.', editing:'Enviada a edición.', scheduled:'Programada en el calendario.', published:'Publicada en la demo. No se ha publicado nada real.' };
  var frame = 0, lastTs = 0, saveTimer = 0, msgTimer = 0;
  var nbsp = String.fromCharCode(160);
  function node(tag, className, text){
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function control(label, handler, id){
    var b = node('button','btn sec mini',label);
    b.type = 'button';
    if (id) b.id = id;
    b.addEventListener('click', handler);
    return b;
  }
  function piece(){
    for (var i = 0; i < state.pieces.length; i++) if (state.pieces[i].id === state.selectedId) return state.pieces[i];
    return state.pieces[0];
  }
  function notify(text, bad){
    msgEl.textContent = text;
    msgEl.className = bad ? 'msg bad' : 'msg';
    clearTimeout(msgTimer);
    msgTimer = setTimeout(function(){ msgEl.textContent = ''; }, 7000);
  }
  function persist(){
    clearTimeout(saveTimer);
    try {
      localStorage.setItem(storageKey, JSON.stringify({
        version: 1,
        view: state.view,
        selectedId: state.selectedId,
        mode: state.mode,
        fontScale: state.fontScale,
        theme: state.theme,
        speed: state.speed,
        edited: state.edited,
        copied: state.copied,
        utm: state.utm,
        pieces: state.pieces.map(function(p){ return { id: p.id, status: p.status, script: p.script }; })
      }));
      noteEl.textContent = 'Progreso guardado solo en este dispositivo.';
    } catch (_) {
      noteEl.textContent = 'El navegador no permite guardar: la demo funciona igual hasta que cierres la pestaña.';
    }
  }
  function go(view){
    state.view = view;
    persist();
    render();
  }
  function render(){
    stopPlay();
    var current = piece();
    state.selectedId = current.id;
    renderNav();
    renderProgress(current);
    viewEl.textContent = '';
    if (demoProgress(state, current).count === 4) {
      var done = node('div','planner-summary');
      done.appendChild(node('strong','','Recorrido completo. '));
      done.appendChild(document.createTextNode('Has editado, grabado, publicado y atribuido una pieza. Así funciona cada pieza de tu mes. '));
      var link = node('a','','Agendar llamada');
      link.href = '/gracias/demo';
      done.appendChild(link);
      viewEl.appendChild(done);
    }
    if (state.view === 'hoy') renderHoy(current);
    else if (state.view === 'estudio') renderEstudio(current);
    else if (state.view === 'calendario') renderCalendario();
    else if (state.view === 'analisis') renderAnalisis();
    else renderAtribucion();
  }
  function renderNav(){
    [navEl, tabsEl].forEach(function(host){
      host.textContent = '';
      views.forEach(function(pair){
        var b = node('button', pair[0] === state.view ? 'active' : '', pair[1]);
        b.type = 'button';
        b.setAttribute('aria-pressed', pair[0] === state.view ? 'true' : 'false');
        b.addEventListener('click', function(){ go(pair[0]); });
        host.appendChild(b);
      });
    });
  }
  function renderProgress(current){
    var tasks = demoProgress(state, current);
    tasksEl.textContent = '';
    var title = node('p');
    title.appendChild(node('strong','','Tu recorrido'));
    title.appendChild(document.createTextNode(' · ' + tasks.count + '/4'));
    tasksEl.appendChild(title);
    taskKeys.forEach(function(key, i){
      var row = node('div','demo-task' + (tasks[key] ? ' done' : ''));
      row.appendChild(node('i','', tasks[key] ? '✓' : String(i + 1)));
      row.appendChild(node('span','', taskLabels[i]));
      tasksEl.appendChild(row);
    });
    progressEl.textContent = 'Recorrido: ' + tasks.count + ' de 4 pasos completados.';
  }
  function statusChip(p){
    return node('span','chip' + (p.status === 'published' ? ' accent' : ''), DEMO_STATUS_LABELS[p.status] || p.status);
  }
  function pieceHead(kicker, title, text){
    var head = node('div','demo-piece-head');
    var box = node('div');
    box.appendChild(node('div','num',kicker));
    if (title) box.appendChild(node('h2','',title));
    if (text) box.appendChild(node('p','',text));
    head.appendChild(box);
    head.appendChild(node('span','sp'));
    return head;
  }
  function actionButton(p){
    var b = node('button', p.status === 'published' ? 'btn sec' : 'btn accent', demoActionLabel(p.status));
    b.type = 'button';
    b.id = 'demoAdvance';
    if (p.status === 'published') b.disabled = true;
    else b.addEventListener('click', function(){ advance(p); });
    return b;
  }
  function advance(p){
    var next = demoNextStatus(p.status);
    if (!next) return;
    p.status = next;
    persist();
    render();
    notify(advanceMessages[next] || 'Estado actualizado.');
  }
  function hint(p){
    return node('p','demo-notice', demoNextHint(state, p));
  }
  function pieceList(current){
    var aside = node('div');
    aside.appendChild(node('h3','','Tu quincena'));
    state.pieces.forEach(function(p){
      var row = node('button','demo-row' + (p.id === current.id ? ' selected' : ''));
      row.type = 'button';
      var info = node('span');
      info.appendChild(node('small','','Semana ' + p.week + ' · ' + p.day + ' · etapa ' + p.stage));
      info.appendChild(node('strong','',p.title));
      row.appendChild(info);
      row.appendChild(statusChip(p));
      row.addEventListener('click', function(){ state.selectedId = p.id; persist(); render(); });
      aside.appendChild(row);
    });
    return aside;
  }
  function renderHoy(current){
    var head = pieceHead('Hoy te toca grabar · semana ' + current.week + ' · ' + current.day, current.title, 'Tema: ' + current.topic + ' · etapa ' + current.stage + ' · keyword de comentario: ' + current.keyword);
    head.appendChild(statusChip(current));
    viewEl.appendChild(head);
    var layout = node('div','demo-today');
    var main = node('div');
    main.appendChild(node('h3','','Hook'));
    main.appendChild(node('p','demo-hook',current.hook));
    main.appendChild(node('h3','','Notas para la toma'));
    var ol = node('ol','demo-bullets');
    current.bullets.forEach(function(b){ ol.appendChild(node('li','',b)); });
    main.appendChild(ol);
    main.appendChild(node('h3','','Producción'));
    var bar = node('div','demo-toolbar');
    bar.appendChild(actionButton(current));
    var open = control('Abrir guion en Estudio', function(){ go('estudio'); });
    open.className = 'btn sec';
    bar.appendChild(open);
    main.appendChild(bar);
    main.appendChild(hint(current));
    layout.appendChild(main);
    layout.appendChild(pieceList(current));
    viewEl.appendChild(layout);
  }
  function togglePlay(){
    var el = document.getElementById('demoPrompt');
    if (!el) return;
    if (state.playing) { stopPlay(); return; }
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) el.scrollTop = 0;
    state.playing = true;
    lastTs = performance.now();
    frame = requestAnimationFrame(step);
    var b = document.getElementById('demoPlay');
    if (b) b.textContent = 'Pausar';
  }
  function step(ts){
    var el = document.getElementById('demoPrompt');
    if (!el || !state.playing) { state.playing = false; return; }
    var delta = Math.min(64, ts - lastTs);
    lastTs = ts;
    el.scrollTop += 26 * state.speed * delta / 1000;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) { stopPlay(); return; }
    frame = requestAnimationFrame(step);
  }
  function stopPlay(){
    state.playing = false;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    var b = document.getElementById('demoPlay');
    if (b) b.textContent = 'Reproducir';
  }
  function renderEstudio(current){
    var head = pieceHead('Estudio', current.title, 'Ajusta el guion a tu voz y léelo en el teleprompter antes de la toma.');
    head.appendChild(statusChip(current));
    viewEl.appendChild(head);
    var seg = node('div','demo-seg');
    [['script','Guion'],['bullets','Bullets']].forEach(function(pair){
      var b = node('button', state.mode === pair[0] ? 'active' : '', pair[1]);
      b.type = 'button';
      b.id = 'demoMode' + pair[0];
      b.setAttribute('aria-pressed', state.mode === pair[0] ? 'true' : 'false');
      b.addEventListener('click', function(){ state.mode = pair[0]; persist(); render(); });
      seg.appendChild(b);
    });
    viewEl.appendChild(seg);
    if (state.mode === 'bullets') {
      var wrap = node('div','demo-script');
      wrap.id = 'demoBullets';
      var list = node('ol','demo-bullets');
      current.bullets.forEach(function(b){ list.appendChild(node('li','',b)); });
      wrap.appendChild(list);
      viewEl.appendChild(wrap);
      viewEl.appendChild(node('p','note','Los bullets son tu chuleta para la toma. El texto palabra por palabra está en Guion.'));
    } else {
      var editor = node('div','demo-script', current.script);
      editor.id = 'demoScript';
      editor.setAttribute('contenteditable','true');
      editor.setAttribute('role','textbox');
      editor.setAttribute('aria-label','Guion editable');
      editor.setAttribute('aria-multiline','true');
      editor.setAttribute('spellcheck','false');
      editor.setAttribute('data-piece', current.id);
      editor.addEventListener('input', function(){
        current.script = editor.innerText.split(nbsp).join(' ');
        state.edited[current.id] = true;
        var prompt = document.getElementById('demoPrompt');
        if (prompt) prompt.textContent = current.script;
        var restore = document.getElementById('demoRestoreBtn');
        if (restore) restore.disabled = false;
        clearTimeout(saveTimer);
        saveTimer = setTimeout(function(){ persist(); renderProgress(current); }, 300);
      });
      editor.addEventListener('keydown', function(ev){
        if (ev.key === 'Enter') { ev.preventDefault(); document.execCommand('insertLineBreak'); }
      });
      editor.addEventListener('paste', function(ev){
        ev.preventDefault();
        var text = ev.clipboardData ? ev.clipboardData.getData('text') : '';
        document.execCommand('insertText', false, text);
      });
      viewEl.appendChild(editor);
      var bar = node('div','demo-toolbar');
      var restore = control('Restaurar guion original', function(){
        var original = demoInitialState().pieces.filter(function(p){ return p.id === current.id; })[0];
        current.script = original.script;
        delete state.edited[current.id];
        persist();
        render();
        notify('Guion restaurado al original.');
      }, 'demoRestoreBtn');
      restore.disabled = !state.edited[current.id];
      bar.appendChild(restore);
      bar.appendChild(node('span','note','Edítalo con tu voz. Los cambios se guardan solo en este dispositivo.'));
      viewEl.appendChild(bar);
    }
    var studio = node('div');
    studio.appendChild(node('h3','','Teleprompter'));
    var controls = node('div','demo-toolbar');
    controls.appendChild(control('A−', function(){ state.fontScale = demoStep(DEMO_FONT_STEPS, state.fontScale, -1); persist(); render(); }, 'demoFontMinus'));
    controls.appendChild(control('A+', function(){ state.fontScale = demoStep(DEMO_FONT_STEPS, state.fontScale, 1); persist(); render(); }, 'demoFontPlus'));
    controls.appendChild(node('span','chip demo-chip','Letra ' + Math.round(state.fontScale * 100) + '%'));
    controls.appendChild(control(state.theme === 'dark' ? 'Tema claro' : 'Tema oscuro', function(){ state.theme = state.theme === 'dark' ? 'light' : 'dark'; persist(); render(); }, 'demoTheme'));
    controls.appendChild(control('Más lento', function(){ state.speed = demoStep(DEMO_SPEED_STEPS, state.speed, -1); persist(); render(); }, 'demoSpeedMinus'));
    controls.appendChild(node('span','chip demo-chip','Velocidad ×' + state.speed));
    controls.appendChild(control('Más rápido', function(){ state.speed = demoStep(DEMO_SPEED_STEPS, state.speed, 1); persist(); render(); }, 'demoSpeedPlus'));
    var play = control('Reproducir', togglePlay, 'demoPlay');
    play.className = 'btn accent';
    controls.appendChild(play);
    controls.appendChild(control('Volver arriba', function(){ var el = document.getElementById('demoPrompt'); if (el) el.scrollTop = 0; }, 'demoTop'));
    studio.appendChild(controls);
    var prompt = node('div','teleprompter' + (state.theme === 'light' ? ' light' : ''), current.script);
    prompt.id = 'demoPrompt';
    prompt.style.fontSize = Math.round(28 * state.fontScale) + 'px';
    prompt.setAttribute('aria-label','Teleprompter');
    studio.appendChild(prompt);
    viewEl.appendChild(studio);
  }
  function renderCalendario(){
    var head = pieceHead('Calendario · ciclo 7/7/1','Tu quincena, pieza a pieza','Días 1-7 grabas · Días 8-14 editamos · Día 15 planificamos. Elige una pieza para abrirla.');
    viewEl.appendChild(head);
    [1,2].forEach(function(week){
      viewEl.appendChild(node('h3','','Semana ' + week));
      var grid = node('div','demo-calendar');
      state.pieces.filter(function(p){ return p.week === week; }).forEach(function(p){
        var day = node('button','demo-day' + (p.id === state.selectedId ? ' selected' : ''));
        day.type = 'button';
        day.appendChild(node('small','', p.day + ' · ' + p.topic));
        day.appendChild(node('strong','', p.title));
        day.appendChild(statusChip(p));
        day.addEventListener('click', function(){ state.selectedId = p.id; persist(); render(); });
        grid.appendChild(day);
      });
      viewEl.appendChild(grid);
    });
    var bar = node('div','demo-toolbar');
    var hoy = node('button','btn accent','Abrir en Hoy');
    hoy.type = 'button';
    hoy.addEventListener('click', function(){ go('hoy'); });
    bar.appendChild(hoy);
    bar.appendChild(control('Abrir en Estudio', function(){ go('estudio'); }));
    viewEl.appendChild(bar);
    viewEl.appendChild(hint(piece()));
  }
  function decimal(value){ return String(value).replace('.',','); }
  function metric(grid, value, label){
    var box = node('div','demo-metric');
    box.appendChild(node('b','',value));
    box.appendChild(node('span','',label));
    grid.appendChild(box);
  }
  function renderAnalisis(){
    var head = pieceHead('Análisis','Qué hizo cada pieza publicada','Vistas, señales y contactos por pieza. En el portal real estos datos llegan desde la plataforma.');
    viewEl.appendChild(head);
    var published = state.pieces.filter(function(p){ return p.status === 'published'; });
    if (!published.length) {
      viewEl.appendChild(node('div','planner-empty','Todavía no hay piezas publicadas en esta demo. Publica una desde Hoy para verla aquí.'));
      return;
    }
    var banner = node('div','planner-summary');
    banner.appendChild(node('strong','','Datos sintéticos de demostración. '));
    banner.appendChild(document.createTextNode('No son métricas de un cliente ni de ContentFuel.'));
    viewEl.appendChild(banner);
    demoInsights(state.pieces).rows.forEach(function(row){
      var card = node('article','demo-card');
      card.appendChild(node('h3','',row.title));
      var grid = node('div','demo-metric-grid');
      metric(grid, row.views.toLocaleString('es-ES'), 'vistas');
      metric(grid, decimal(row.sharesPer1k), 'compartidos /1k vistas');
      metric(grid, decimal(row.savesPer1k), 'guardados /1k vistas');
      metric(grid, decimal(row.retention.toFixed(1)) + ' s', 'tiempo medio de visionado');
      metric(grid, String(row.leads), 'contactos atribuidos');
      metric(grid, decimal(row.leadsPer1k), 'contactos /1k vistas');
      card.appendChild(grid);
      viewEl.appendChild(card);
    });
    published.filter(function(p){ return !p.metrics || !(p.metrics.views > 0); }).forEach(function(p){
      var card = node('article','demo-card');
      card.appendChild(node('h3','',p.title));
      card.appendChild(node('p','note','Publicada en la demo, sin métricas todavía. En el portal real aparecen cuando la plataforma las publica.'));
      viewEl.appendChild(card);
    });
    viewEl.appendChild(node('h3','','Qué haríamos con esto'));
    demoInsights(state.pieces).notes.forEach(function(text){ viewEl.appendChild(node('p','demo-notice',text)); });
  }
  function selectedUtmPiece(){
    var select = document.getElementById('demoUtmPiece');
    return state.pieces[Number(select && select.value)] || state.pieces[0];
  }
  function utmField(labelText, key, id, wide){
    var wrap = node('div','field' + (wide ? ' wide' : ''));
    var label = node('label','',labelText);
    label.htmlFor = id;
    wrap.appendChild(label);
    var input = node('input');
    input.type = 'text';
    input.id = id;
    input.value = state.utm[key];
    input.maxLength = key === 'base' ? 300 : 80;
    input.addEventListener('input', function(){ state.utm[key] = input.value.slice(0, input.maxLength); updateLink(true); });
    wrap.appendChild(input);
    return wrap;
  }
  function updateLink(save){
    var linkEl = document.getElementById('demoLink');
    var msg = document.getElementById('demoUtmMsg');
    if (!linkEl || !msg) return;
    var p = selectedUtmPiece();
    linkEl.textContent = demoUtm(state.utm.base, p, { source: state.utm.source, medium: state.utm.medium, campaign: state.utm.campaign });
    var valid = !!demoValidUrl(state.utm.base);
    msg.textContent = valid ? '' : 'URL destino no válida: se usa la de la guía.';
    msg.className = valid ? 'msg' : 'msg bad';
    var keyword = document.getElementById('demoKeyword');
    if (keyword) keyword.textContent = p.keyword;
    if (save) persist();
  }
  function copyText(text, ok){
    function fallback(){
      var area = node('textarea');
      area.value = text;
      area.setAttribute('readonly','');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      var copied = false;
      try { copied = document.execCommand('copy'); } catch (_) { copied = false; }
      area.remove();
      if (copied) ok(); else notify('No se pudo copiar solo: selecciona el texto y cópialo a mano.', true);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fallback);
    else fallback();
  }
  function renderAtribucion(){
    var head = pieceHead('Atribución','Cada contacto, unido a la pieza que lo trajo','Cada pieza tiene su keyword de comentario y su enlace con UTM. Así sabes qué vídeo trajo cada contacto.');
    viewEl.appendChild(head);
    var chain = node('div','demo-chain');
    ['1 · Pieza con keyword','2 · Comentario o DM','3 · Enlace con UTM','4 · Contacto atribuido'].forEach(function(t){ chain.appendChild(node('div','',t)); });
    viewEl.appendChild(chain);
    var form = node('div','form-card demo-form-card');
    var grid = node('div','demo-form-grid');
    var wrap = node('div','field wide');
    var label = node('label','','Pieza');
    label.htmlFor = 'demoUtmPiece';
    wrap.appendChild(label);
    var select = node('select');
    select.id = 'demoUtmPiece';
    state.pieces.forEach(function(p, i){ var option = node('option','', p.title + ' (' + p.id + ')'); option.value = String(i); select.appendChild(option); });
    select.value = String(Math.max(0, state.pieces.indexOf(piece())));
    select.addEventListener('change', function(){
      var p = selectedUtmPiece();
      state.selectedId = p.id;
      updateLink(true);
      renderProgress(p);
    });
    wrap.appendChild(select);
    grid.appendChild(wrap);
    grid.appendChild(utmField('URL destino','base','demoUtmBase',true));
    grid.appendChild(utmField('Fuente (utm_source)','source','demoUtmSource'));
    grid.appendChild(utmField('Medio (utm_medium)','medium','demoUtmMedium'));
    grid.appendChild(utmField('Campaña (utm_campaign)','campaign','demoUtmCampaign'));
    form.appendChild(grid);
    var bar = node('div','demo-toolbar');
    var copyBtn = node('button','btn accent','Copiar enlace');
    copyBtn.type = 'button';
    copyBtn.id = 'demoCopy';
    copyBtn.addEventListener('click', function(){
      var p = selectedUtmPiece();
      copyText(document.getElementById('demoLink').textContent, function(){
        state.copied[p.id] = true;
        persist();
        render();
        notify('Enlace copiado. Sus contactos quedan atribuidos a «' + p.title + '».');
      });
    });
    bar.appendChild(copyBtn);
    var msg = node('span','msg');
    msg.id = 'demoUtmMsg';
    bar.appendChild(msg);
    form.appendChild(bar);
    var linkEl = node('p','demo-link');
    linkEl.id = 'demoLink';
    form.appendChild(linkEl);
    viewEl.appendChild(form);
    var keywordCard = node('div','form-card demo-form-card');
    var line = node('p','demo-keyword');
    line.appendChild(node('strong','','Keyword de comentario: '));
    var keyword = node('code');
    keyword.id = 'demoKeyword';
    line.appendChild(keyword);
    keywordCard.appendChild(line);
    keywordCard.appendChild(control('Copiar keyword', function(){
      var p = selectedUtmPiece();
      copyText(p.keyword, function(){ notify('Keyword copiada: ' + p.keyword + '.'); });
    }, 'demoCopyKeyword'));
    viewEl.appendChild(keywordCard);
    var rows = state.pieces.filter(function(p){ return p.status === 'published' && p.metrics && p.metrics.views > 0; });
    if (rows.length) {
      viewEl.appendChild(node('h3','','Contactos atribuidos en la demo'));
      var wrapTable = node('div','perf-table-wrap');
      var table = node('table','perf-table');
      table.innerHTML = '<thead><tr><th>Pieza</th><th>Keyword</th><th>Contactos</th><th>utm_content</th></tr></thead>';
      var tbody = node('tbody');
      rows.forEach(function(p){
        var tr = node('tr');
        tr.appendChild(node('td','',p.title));
        tr.appendChild(node('td','',p.keyword));
        tr.appendChild(node('td','',String(p.metrics.leads)));
        tr.appendChild(node('td','',p.id));
        tbody.appendChild(tr);
      });
      table.appendChild(tbody);
      wrapTable.appendChild(table);
      viewEl.appendChild(wrapTable);
    }
    updateLink(false);
  }
  document.getElementById('demoResetBtn').addEventListener('click', function(){
    if (!window.confirm('¿Reiniciar la demo? Se perderá el progreso guardado en este navegador.')) return;
    try { localStorage.removeItem(storageKey); } catch (_) {}
    state = demoInitialState();
    render();
    noteEl.textContent = 'Demo reiniciada.';
    notify('Demo reiniciada.');
  });
  var saved = null;
  try { saved = JSON.parse(localStorage.getItem(storageKey) || 'null'); } catch (_) { saved = null; }
  state = demoHydrate(saved);
  render();
})();
</script>
</body></html>`;
}

function vslRendimiento() {
  return `${funnelHead("Analizador de rendimiento de contenido", "Analiza tus vídeos con tus propias métricas y sal con tres acciones concretas para el próximo ciclo.", { robots: "noindex,follow" })}
${nav("/vsl/demo", "Ver el portal")}
<main>
  <section class="hero">
    <div class="shell hero-grid">
      <div>
        <h1 class="hero-title">Analiza tus últimos vídeos</h1>
        <p class="hero-sub">Pega tus métricas, compara cada pieza dentro de tu cuenta y sal con tres acciones concretas para el próximo ciclo.</p>
        <div class="row">
          <a class="cta accent" href="#analizador">Analizar mis vídeos</a>
          <a class="cta ghost" href="#video">Ver explicación</a>
        </div>
        <div class="hero-tags">
          <span class="tag">${ico("grafico", 14)} métrica real</span>
          <span class="tag">${ico("ojo", 14)} retención</span>
          <span class="tag">${ico("enlace", 14)} atribución</span>
        </div>
      </div>
      ${videoPlaceholder("rendimiento", "VSL rendimiento", "Explicación simple del sistema de dato: qué medimos, cómo interpretamos y cómo llega al cliente.")}
    </div>
  </section>

  <section class="block analyzer-section" id="analizador" data-od-id="analizador-rendimiento">
    <div class="shell">
      <div class="planner-heading">
        <div class="num">Herramienta gratuita</div>
        <h2 class="block-title">Tu próximo ciclo empieza con datos, no con sensaciones</h2>
        <p class="block-sub">Añade tus vídeos o pega un CSV. El análisis ocurre en tu navegador; no enviamos tus métricas a ningún servidor.</p>
      </div>
      <div class="analyzer-actions no-print">
        <button class="btn accent" id="perfAdd" type="button">Añadir un vídeo</button>
        <button class="btn sec" id="perfDemo" type="button">Cargar ejemplo demo</button>
        <button class="btn sec" id="perfTemplateBtn" type="button">Descargar plantilla CSV</button>
      </div>
      <div class="form-card analyzer-import no-print">
        <label for="perfCsv"><strong>Pegar datos en CSV</strong></label>
        <textarea id="perfCsv" placeholder="titulo,views,shares,saves,comments,likes,retention_s,leads"></textarea>
        <div class="form-actions">
          <button class="btn" id="perfImport" type="button">Importar y analizar</button>
          <span class="msg" id="perfImportMsg" aria-live="polite"></span>
        </div>
        <details><summary>Columnas admitidas</summary><p>Obligatorias: <code>titulo</code> y <code>views</code>. Opcionales: <code>tema, formato, hook, shares, saves, comments, likes, retention_s, leads</code>. También se admiten sus equivalentes en español.</p></details>
      </div>
      <div id="perfList" class="no-print"></div>
      <p class="planner-save-note no-print" id="perfSaveNote" aria-live="polite">Los datos se guardan solo en este dispositivo.</p>
      <div id="perfEmpty" class="planner-empty">Añade tu primer vídeo o importa un CSV. Si solo quieres ver cómo funciona, carga el ejemplo demo, claramente rotulado como sintético.</div>
      <section id="perfReport" class="perf-report" aria-label="Informe de rendimiento" hidden>
        <div id="perfDemoNote" class="planner-summary" hidden><strong>Datos sintéticos de demostración.</strong> No son métricas de un cliente ni de ContentFuel.</div>
        <div id="perfSummary" class="perf-summary-grid"></div>
        <h2 class="block-title">Qué hacer a continuación</h2>
        <div id="perfRecommendations" class="perf-recommendations"></div>
        <div class="planner-toolbar no-print">
          <button class="btn sec" id="perfExportBtn" type="button">Descargar análisis CSV</button>
          <button class="btn sec" id="perfPrintBtn" type="button">Guardar informe en PDF</button>
          <button class="btn sec" id="perfResetBtn" type="button">Borrar datos</button>
        </div>
        <div class="perf-table-wrap" id="perfTable"></div>
        <p class="note">El score compara señales por vista dentro de este mismo conjunto. Es una guía para decidir pruebas, no una predicción de ventas ni una nota universal.</p>
      </section>
    </div>
  </section>

  <section class="block">
    <div class="shell">
      <h2 class="block-title">Qué medimos</h2>
      <div class="grid-3">
        <div class="card"><div class="num">01</div><h3>Retención</h3><p>Tiempo medio de visionado por pieza. La plataforma no da curva por segundo; usamos proxy honesto.</p></div>
        <div class="card"><div class="num">02</div><h3>Interacción</h3><p>Compartidos, guardados, comentarios y likes. Comparados por vista y dentro de la misma cuenta.</p></div>
        <div class="card"><div class="num">03</div><h3>Contacto atribuido</h3><p>Cada pieza sale con link con UTM. El link conecta vídeo con comentario, DM, landing y lead.</p></div>
      </div>
    </div>
  </section>

  <section class="block">
    <div class="shell">
      <h2 class="block-title">Cómo lo interpretamos</h2>
      <div class="grid-2">
        <div class="card">
          <h3>No es el like aislado</h3>
          <p>Un vídeo con muchas vistas y cero compartidos o guardados no está haciendo trabajo. Nos interesa qué provoca, no solo cuánta gente lo vio.</p>
        </div>
        <div class="card">
          <h3>Comparación real</h3>
          <p>Comparamos por pieza y por quincena. No cruzamos métricas de cuentas distintas ni usamos cifras que no podamos probar.</p>
        </div>
        <div class="card">
          <h3>Hook y tema</h3>
          <p>Sabemos qué hook retiene y qué tema genera acción. Ese patrón vuelve al plan del mes siguiente.</p>
        </div>
        <div class="card">
          <h3>Atribución real</h3>
          <p>Cada contacto queda unido al vídeo que lo trajo. Sin atribuir ventas que no podamos demostrar.</p>
        </div>
      </div>
    </div>
  </section>

  <section class="block">
    <div class="shell grid-2">
      <a class="card" href="/muestra">
        <div class="num">Muestra</div>
        <h3>7 guiones con tu voz</h3>
        <p>Motor genera, humano revisa antes de enviar.</p>
      </a>
      <a class="card" href="/gracias/rendimiento">
        <div class="num">Siguiente</div>
        <h3>Agendar llamada</h3>
        <p>30 minutos, tu caso concreto.</p>
      </a>
    </div>
  </section>
</main>
${footer()}
<script>${performanceRuntime()}</script>
<script>
(function(){
  var list = document.getElementById('perfList');
  if (!list) return;
  var empty = document.getElementById('perfEmpty');
  var report = document.getElementById('perfReport');
  var saveNote = document.getElementById('perfSaveNote');
  var importMsg = document.getElementById('perfImportMsg');
  var raw = [], isDemo = false;
  var storageKey = 'cf_performance_v1';
  var metricFields = ['views','shares','saves','comments','likes','retention_s','leads'];
  function node(tag, className, text){
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function blank(){
    return { title:'', topic:'', format:'reel', hook:'', views:'', shares:'', saves:'', comments:'', likes:'', retention_s:'', leads:'' };
  }
  function demoRows(){
    return [
      { title:'Cómo ordenar tu semana de contenido', topic:'planificación', format:'reel', hook:'No necesitas más ideas, necesitas un orden', views:10000, shares:400, saves:600, comments:100, likes:500, retention_s:12.4, leads:12 },
      { title:'Mi proceso de edición paso a paso', topic:'edición', format:'reel', hook:'Así edito sin perder una tarde', views:8000, shares:40, saves:80, comments:20, likes:400, retention_s:15.1, leads:2 },
      { title:'Publicar todos los días', topic:'frecuencia', format:'reel', hook:'La constancia no siempre es la respuesta', views:12000, shares:12, saves:24, comments:6, likes:600, retention_s:8.2, leads:0 }
    ];
  }
  function persist(message){
    try {
      localStorage.setItem(storageKey, JSON.stringify({ version:1, raw:raw, isDemo:isDemo }));
      saveNote.textContent = message || (isDemo ? 'Ejemplo demo guardado en este dispositivo.' : 'Datos guardados solo en este dispositivo.');
    } catch (_) { saveNote.textContent = 'El navegador no permite guardar. Descarga el análisis antes de salir.'; }
  }
  function field(video, index, key, labelText, type){
    var wrap = node('div','field' + (['title','topic','hook'].includes(key) ? ' wide' : ''));
    var label = node('label','',labelText);
    var input;
    if (key === 'format') {
      input = node('select');
      [['reel','Reel'],['tiktok','TikTok'],['short','Short'],['carrusel','Carrusel'],['youtube','YouTube'],['otro','Otro']].forEach(function(pair){ var option = node('option','',pair[1]); option.value = pair[0]; input.appendChild(option); });
    } else {
      input = node('input');
      input.type = type || 'text';
      if (metricFields.includes(key)) { input.min = '0'; input.step = key === 'retention_s' ? '0.1' : '1'; input.inputMode = 'decimal'; }
      else input.maxLength = key === 'hook' ? 300 : 180;
    }
    input.value = video[key] === null || video[key] === undefined ? '' : video[key];
    input.dataset.index = index;
    input.dataset.field = key;
    input.setAttribute('aria-label', labelText + ' del vídeo ' + (index + 1));
    wrap.appendChild(label); wrap.appendChild(input);
    return wrap;
  }
  function renderList(){
    list.textContent = '';
    raw.forEach(function(video,index){
      var detail = node('details','perf-item');
      var summary = node('summary');
      summary.appendChild(node('strong','',video.title || 'Vídeo ' + (index + 1)));
      var a = perfScore(video);
      summary.appendChild(node('span','chip perf-score',(video.title && Number(video.views) > 0) ? a.score + '/100 · ' + a.label : 'Sin datos'));
      detail.appendChild(summary);
      var fields = node('div','perf-fields');
      fields.appendChild(field(video,index,'title','Título','text'));
      fields.appendChild(field(video,index,'topic','Tema','text'));
      fields.appendChild(field(video,index,'format','Formato','select'));
      fields.appendChild(field(video,index,'hook','Hook','text'));
      [['views','Vistas'],['shares','Compartidos'],['saves','Guardados'],['comments','Comentarios'],['likes','Likes'],['retention_s','Tiempo medio (s)'],['leads','Contactos']].forEach(function(pair){ fields.appendChild(field(video,index,pair[0],pair[1],'number')); });
      var del = node('button','btn sec mini perf-delete','Eliminar vídeo');
      del.type = 'button'; del.dataset.delete = index;
      fields.appendChild(del);
      detail.appendChild(fields);
      list.appendChild(detail);
    });
  }
  function stat(value,label){
    var box = node('div','perf-stat');
    box.appendChild(node('b','',value));
    box.appendChild(node('span','',label));
    return box;
  }
  function percent(value){ return (value * 100).toFixed(2).replace('.',',') + '%'; }
  function renderReport(){
    var analysis = perfAnalyze(raw);
    report.hidden = !analysis.videos.length;
    empty.hidden = !!analysis.videos.length;
    if (!analysis.videos.length) {
      empty.textContent = raw.length ? 'Añade un título y al menos una vista para analizar cada vídeo.' : 'Añade tu primer vídeo o importa un CSV. Si solo quieres ver cómo funciona, carga el ejemplo demo, claramente rotulado como sintético.';
      return;
    }
    document.getElementById('perfDemoNote').hidden = !isDemo;
    var summary = document.getElementById('perfSummary');
    summary.textContent = '';
    summary.appendChild(stat(String(analysis.summary.total),'vídeos analizados'));
    summary.appendChild(stat(analysis.summary.average + '/100','score medio orientativo'));
    summary.appendChild(stat(analysis.summary.views.toLocaleString('es-ES'),'vistas en total'));
    summary.appendChild(stat(analysis.summary.leads.toLocaleString('es-ES'),'contactos registrados'));
    var recs = document.getElementById('perfRecommendations');
    recs.textContent = '';
    analysis.recommendations.forEach(function(rec){
      var card = node('article','perf-recommendation');
      card.appendChild(node('h3','',rec.title));
      card.appendChild(node('p','',rec.text));
      recs.appendChild(card);
    });
    var wrap = document.getElementById('perfTable');
    wrap.textContent = '';
    var table = node('table','perf-table');
    table.innerHTML = '<thead><tr><th>Vídeo</th><th>Score</th><th>Vistas</th><th>Compartidos</th><th>Guardados</th><th>Retención</th><th>Contactos</th></tr></thead>';
    var tbody = node('tbody');
    analysis.videos.forEach(function(video){
      var row = node('tr');
      var title = node('td'); title.appendChild(node('strong','',video.title));
      if (video.topic) title.appendChild(node('div','note',video.topic + (video.format ? ' · ' + video.format : '')));
      row.appendChild(title);
      var score = node('td','',video.analysis.score + '/100 · ' + video.analysis.label);
      var bar = node('span','perf-bar'); var fill = node('b'); fill.style.width = Math.max(0,Math.min(100,video.analysis.score)) + '%'; bar.appendChild(fill); score.appendChild(bar); row.appendChild(score);
      row.appendChild(node('td','',video.views.toLocaleString('es-ES')));
      row.appendChild(node('td','',video.shares === null ? 'sin dato' : percent(video.analysis.rates.shares) + ' / vista'));
      row.appendChild(node('td','',video.saves === null ? 'sin dato' : percent(video.analysis.rates.saves) + ' / vista'));
      row.appendChild(node('td','',video.retention_s === null ? 'sin dato' : video.retention_s.toFixed(1) + ' s'));
      row.appendChild(node('td','',video.leads === null ? 'sin dato' : String(video.leads)));
      tbody.appendChild(row);
    });
    table.appendChild(tbody); wrap.appendChild(table);
  }
  function updateItem(input){
    var item = input.closest('.perf-item');
    if (!item) return;
    var video = raw[Number(input.dataset.index)] || {};
    var title = item.querySelector('summary strong');
    var score = item.querySelector('.perf-score');
    if (title) title.textContent = video.title || 'Vídeo ' + (Number(input.dataset.index) + 1);
    if (score) {
      var a = perfScore(video);
      score.textContent = video.title && Number(video.views) > 0 ? a.score + '/100 · ' + a.label : 'Sin datos';
    }
  }
  document.getElementById('perfAdd').addEventListener('click', function(){
    raw.push(blank()); isDemo = false;
    renderList(); renderReport(); persist();
    var last = list.lastElementChild;
    if (last) { last.open = true; var input = last.querySelector('input'); if (input) input.focus(); }
  });
  document.getElementById('perfDemo').addEventListener('click', function(){
    raw = demoRows(); isDemo = true;
    renderList(); renderReport(); persist('Ejemplo sintético cargado. No son datos de un cliente.');
  });
  list.addEventListener('input', function(ev){
    var input = ev.target;
    if (input.dataset.delete !== undefined) return;
    var index = Number(input.dataset.index);
    if (!raw[index]) return;
    raw[index][input.dataset.field] = input.value;
    isDemo = false;
    updateItem(input); renderReport(); persist();
  });
  list.addEventListener('change', function(ev){
    var input = ev.target;
    if (input.dataset.delete !== undefined) return;
    var index = Number(input.dataset.index);
    if (!raw[index]) return;
    raw[index][input.dataset.field] = input.value;
    isDemo = false;
    updateItem(input); renderReport(); persist();
  });
  list.addEventListener('click', function(ev){
    var button = ev.target.closest('[data-delete]');
    if (!button) return;
    raw.splice(Number(button.dataset.delete),1); isDemo = false;
    renderList(); renderReport(); persist();
  });
  document.getElementById('perfImport').addEventListener('click', function(){
    try {
      var imported = perfParseCsv(document.getElementById('perfCsv').value);
      if (!imported.length) throw new Error('No hay filas con datos');
      raw = imported; isDemo = false;
      renderList(); renderReport(); persist('CSV importado y guardado en este dispositivo.');
      importMsg.className = 'msg'; importMsg.textContent = imported.length + ' filas importadas.';
    } catch (e) { importMsg.className = 'msg bad'; importMsg.textContent = e.message || 'No se pudo importar.'; }
  });
  function download(name, content, type){
    var blob = new Blob([content], { type:type });
    var url = URL.createObjectURL(blob);
    var a = node('a'); a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(url); },1000);
  }
  document.getElementById('perfTemplateBtn').addEventListener('click', function(){ download('plantilla-rendimiento.csv',perfTemplate(),'text/csv;charset=utf-8'); });
  document.getElementById('perfExportBtn').addEventListener('click', function(){ if (perfAnalyze(raw).videos.length) download('analisis-contenido.csv',perfExport(raw),'text/csv;charset=utf-8'); });
  document.getElementById('perfPrintBtn').addEventListener('click', function(){ if (perfAnalyze(raw).videos.length) window.print(); });
  document.getElementById('perfResetBtn').addEventListener('click', function(){
    if (!window.confirm('¿Borrar todos los datos de este análisis?')) return;
    raw = []; isDemo = false;
    try { localStorage.removeItem(storageKey); } catch (_) {}
    renderList(); renderReport();
    saveNote.textContent = 'Datos eliminados de este dispositivo.';
  });
  try {
    var saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (saved && Array.isArray(saved.raw)) { raw = saved.raw.filter(function(v){ return v && typeof v === 'object'; }); isDemo = !!saved.isDemo; }
  } catch (_) { saveNote.textContent = 'No se pudo recuperar el análisis anterior.'; }
  renderList(); renderReport();
})();
</script>
</body></html>`;
}

function guiaContent() {
  return `<div class="doc" id="guiaDocumento">
    <h2>Cómo planificar un mes completo</h2>
    <p>Un mes real, 20 vídeos, con sistema. No es un curso de marketing; es la operación que usamos con clientes.</p>
    <h3>0. Tu diferenciador</h3>
    <ul><li>Tu historia en una frase.</li><li>El problema que resuelves mejor que nadie.</li><li>Qué no vas a prometer.</li></ul>
    <h3>1. Investigación</h3>
    <ul><li>5 referentes del nicho.</li><li>20-30 vídeos top.</li><li>Qué hook, tema y CTA repiten.</li><li>Qué pregunta tu audiencia una y otra vez.</li></ul>
    <h3>2. Playbook</h3>
    <ul><li>Temas que ya funcionan.</li><li>Series/temas propios.</li><li>Hooks y CTA que funcionan.</li><li>Huecos de contenido que nadie cubre.</li></ul>
    <h3>3. Estrategia del mes</h3>
    <ul><li>Reparto por etapa: educar / conectar / convertir.</li><li>Objetivo del mes: vistas, guardados, contactos o llamadas.</li><li>Un solo CTA por pieza.</li></ul>
    <h3>4. Guiones</h3>
    <ul><li>20 guiones: 10 por quincena.</li><li>Estructura: hook → promesa → desarrollo → payoff → CTA.</li><li>Revisión humana antes de grabar.</li></ul>
    <h3>5. Producción</h3>
    <ul><li>d1-7 grabación.</li><li>d8-14 edición.</li><li>d15 calendarización.</li></ul>
    <h3>6. Publicación</h3>
    <ul><li>Calendario visible.</li><li>Estados: planificado → grabado → en edición → programado → publicado.</li></ul>
    <h3>7. Medición y aprendizaje</h3>
    <ul><li>Vistas, alcance, compartidos, guardados, comentarios, likes.</li><li>Retención proxy.</li><li>Atribución por link.</li><li>Cada quincena decide: más de lo que retiene, menos de lo que solo gusta.</li></ul>
    <h3>Cómo pasar de la investigación a 20 ideas</h3>
    <ol><li>Elige cinco referentes que hablen a una audiencia parecida a la tuya. Reúne entre 20 y 30 vídeos en total; no copies sus frases.</li><li>Para cada vídeo apunta tema, primera frase, formato y pregunta que responde. Busca patrones que se repitan y anota los comentarios que abran nuevas preguntas.</li><li>Escoge cuatro temas que conecten tu experiencia con esas preguntas. Propón cinco piezas por tema: una explicación, un error, un ejemplo, una opinión y una respuesta a una duda.</li><li>Revisa que cada idea tenga un propósito: educar, conectar o invitar a dar el siguiente paso. No todas las piezas tienen que vender.</li></ol>
    <h3>Ejemplo: de una duda a un guion</h3>
    <p><strong>Pregunta:</strong> «¿Por qué publico y nadie me pregunta por mi servicio?»<br><strong>Hook:</strong> «Publicar más no siempre te dice qué contenido trae contactos».<br><strong>Desarrollo:</strong> explica que una pieza puede alcanzar a muchas personas sin indicarles qué hacer después. Propón probar un CTA claro y registrar de dónde llegan las conversaciones.<br><strong>Payoff:</strong> así podrás comparar interés y contactos, no solo visualizaciones.<br><strong>CTA:</strong> «Anota qué vídeo mencionan tus próximos contactos».</p>
    <h3>Tu revisión de final de quincena</h3>
    <ol><li>Compara piezas con un objetivo parecido. Anota alcance, guardados, compartidos y contactos cuando dispongas de ellos.</li><li>Busca una hipótesis: ¿qué tema o apertura merece otra prueba? Una cifra aislada no demuestra por qué funcionó.</li><li>Decide una cosa que repetir, una que cambiar y una pregunta que investigar antes de la siguiente grabación.</li></ol>
    <h3>Plantilla semanal</h3>
    <table class="weekly-template"><thead><tr><th>Día</th><th>Etapa</th><th>Tema</th><th>Hook</th><th>CTA</th><th>Estado</th></tr></thead>
    <tbody>
      <tr><td data-label="Día">Lun</td><td data-label="Etapa">Educar</td><td data-label="Tema">...</td><td data-label="Hook">...</td><td data-label="CTA">...</td><td data-label="Estado">planificado</td></tr>
      <tr><td data-label="Día">Mar</td><td data-label="Etapa">Educar</td><td data-label="Tema">...</td><td data-label="Hook">...</td><td data-label="CTA">...</td><td data-label="Estado">planificado</td></tr>
      <tr><td data-label="Día">Mié</td><td data-label="Etapa">Conectar</td><td data-label="Tema">...</td><td data-label="Hook">...</td><td data-label="CTA">...</td><td data-label="Estado">planificado</td></tr>
      <tr><td data-label="Día">Jue</td><td data-label="Etapa">Educar</td><td data-label="Tema">...</td><td data-label="Hook">...</td><td data-label="CTA">...</td><td data-label="Estado">planificado</td></tr>
      <tr><td data-label="Día">Vie</td><td data-label="Etapa">Convertir</td><td data-label="Tema">...</td><td data-label="Hook">...</td><td data-label="CTA">...</td><td data-label="Estado">planificado</td></tr>
    </tbody></table>
    <h3>Plantilla de guion</h3>
    <pre style="white-space:pre-wrap;background:var(--paper);border:1px solid var(--line);border-radius:10px;padding:14px;font-size:14px;">Hook (0-3 s): ...
Promesa (3-8 s): ...
Desarrollo (8-25 s): ...
Payoff (25-35 s): ...
CTA único (35-40 s): ...</pre>
    <h3>Siguiente paso</h3>
    <p>Si quieres que lo hagamos por ti, <a href="/vsl/demo">mira la demo del portal</a> o <a href="/diagnostico">encuentra tu eslabón débil</a>.</p>
  </div>`;
}

function guiaPage() {
  return `${funnelHead("Planificador de 20 vídeos", "Crea y edita tu calendario de 20 vídeos. Exporta el plan a CSV, calendario o PDF.", { robots: "noindex,follow" })}
${nav("/vsl/demo", "Ver la demo")}
<main>
  <section class="hero">
    <div class="shell hero-grid">
      <div>
        <h1 class="hero-title">Planifica tus 20 vídeos de este mes</h1>
        <p class="hero-sub">Genera un calendario editable con tu nicho, tu audiencia y tu oferta. Después expórtalo a CSV, calendario o PDF.</p>
        <div class="row">
          <a class="cta accent" href="#planificador">Crear mi plan</a>
          <a class="cta ghost" href="#guia">Recibir también la guía</a>
          <a class="cta ghost" href="/vsl/demo">Ver la demo</a>
        </div>
        <div class="hero-tags">
          <span class="tag">${ico("calendario", 14)} ciclo 7/7/1</span>
          <span class="tag">${ico("usuario", 14)} guion humano</span>
          <span class="tag">${ico("grafico", 14)} medición</span>
        </div>
      </div>
      <div class="panel">
        <div class="panel-title">Tu plan, listo para trabajar</div>
        <div class="panel-row"><b>20 piezas</b><span class="sp"></span><span class="chip">4 semanas</span></div>
        <div class="panel-row"><b>Cada vídeo</b><span class="sp"></span><span class="chip">tema · hook · CTA</span></div>
        <div class="panel-row"><b>Editable</b><span class="sp"></span><span class="chip">guardado en tu dispositivo</span></div>
        <div class="panel-row"><b>Exportable</b><span class="sp"></span><span class="chip">CSV · ICS · PDF</span></div>
      </div>
    </div>
  </section>

  <section class="block planner-section" id="planificador" data-od-id="planificador-20">
    <div class="shell">
      <div class="planner-heading">
        <div class="num">Herramienta gratuita</div>
        <h2 class="block-title">Crea tu plan de 20 vídeos</h2>
        <p class="block-sub">Rellena tu contexto una vez. Generamos la estructura y tú decides qué publicar. Sin email para empezar.</p>
      </div>
      <div class="planner-layout">
        <aside class="form-card planner-settings no-print" aria-label="Configuración del plan">
          <form id="plannerProfile">
            <div class="field">
              <label for="planNicho">Tu nicho o sector</label>
              <input id="planNicho" name="nicho" maxlength="100" autocomplete="organization" required>
            </div>
            <div class="field">
              <label for="planAudiencia">A quién te diriges</label>
              <input id="planAudiencia" name="audiencia" maxlength="140" required>
            </div>
            <div class="field">
              <label for="planOferta">Tu oferta o producto</label>
              <input id="planOferta" name="oferta" maxlength="160" required>
            </div>
            <div class="field">
              <label for="planPilares">4 pilares de contenido <span style="font-weight:400;">(separados por comas)</span></label>
              <input id="planPilares" name="pilares" maxlength="280" placeholder="Errores, proceso, casos, opinión" required>
            </div>
            <div class="field">
              <label for="planObjetivo">Objetivo principal</label>
              <select id="planObjetivo" name="objetivo">
                <option value="visibilidad">Visibilidad</option>
                <option value="contacto" selected>Contacto</option>
                <option value="llamada">Llamada</option>
                <option value="venta">Venta</option>
              </select>
            </div>
            <div class="field">
              <label for="planCta">CTA personalizado <span style="font-weight:400;">(opcional)</span></label>
              <input id="planCta" name="cta" maxlength="140" placeholder="Comenta PLAN">
            </div>
            <div class="field">
              <label for="planInicio">Primer día de grabación</label>
              <input id="planInicio" name="inicio" type="date" required>
            </div>
            <div class="form-actions">
              <button class="btn accent" type="submit">Generar mi plan</button>
            </div>
          </form>
          <p class="planner-save-note" id="plannerSaveNote" aria-live="polite">El borrador se guarda solo en este dispositivo.</p>
        </aside>
        <div class="planner-output">
          <div class="planner-toolbar no-print" aria-label="Acciones del plan">
            <button class="btn sec" id="planCsvBtn" type="button" disabled>Descargar CSV</button>
            <button class="btn sec" id="planIcsBtn" type="button" disabled>Calendario (.ics)</button>
            <button class="btn sec" id="planPrintBtn" type="button" disabled>Guardar en PDF</button>
            <button class="btn sec" id="planResetBtn" type="button" disabled>Empezar de nuevo</button>
          </div>
          <div class="planner-summary" id="plannerSummary" aria-live="polite">Todavía no hay un plan generado.</div>
          <div class="planner-weeks" id="plannerWeeks">
            <div class="planner-empty">Configura tu plan a la izquierda. Podrás cambiar cada día, etapa, tema, hook, CTA y estado antes de exportarlo.</div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="block">
    <div class="shell grid-2">
      <div class="card"><div class="num">01</div><h3>Investigación</h3><p>5 referentes y 20-30 vídeos top. Sin esto, cualquier guion es a ciegas.</p></div>
      <div class="card"><div class="num">02</div><h3>Playbook</h3><p>Temas, hooks y CTA que funcionan, más los huecos que nadie cubre.</p></div>
      <div class="card"><div class="num">03</div><h3>Estrategia</h3><p>Reparto por etapa y objetivo claro del mes.</p></div>
      <div class="card"><div class="num">04</div><h3>Guiones</h3><p>20 guiones, 10 por quincena, revisados por humanos.</p></div>
      <div class="card"><div class="num">05</div><h3>Producción</h3><p>d1-7 grabación, d8-14 edición, d15 calendarización.</p></div>
      <div class="card"><div class="num">06</div><h3>Medición</h3><p>Por pieza y por quincena, con atribución real.</p></div>
    </div>
  </section>

  <section class="block">
    <div class="shell grid-2">
      <div class="form-card" id="guia">
        <h3 style="font-family:var(--display);font-size:24px;font-weight:700;margin:0 0 12px;">Recibe la guía</h3>
        <form id="guiaForm" data-origen="guia">
          <div class="form-grid">
            <div class="field">
              <label for="gnombre">Tu nombre</label>
              <input id="gnombre" name="nombre" type="text" maxlength="80" autocomplete="name" required>
            </div>
            <div class="field">
              <label for="gmarca">Tu marca o nicho</label>
              <input id="gmarca" name="marca" type="text" maxlength="80" autocomplete="organization" required>
            </div>
            <div class="field" style="grid-column:1 / -1;">
              <label for="gemail">Tu email</label>
              <input id="gemail" name="email" type="email" maxlength="160" autocomplete="email" autocapitalize="none" required>
            </div>
            <input type="hidden" name="web" tabindex="-1" autocomplete="off">
            <div class="form-actions">
              <button type="submit" class="btn accent">Quiero la guía</button>
              <span class="msg" id="guiaMsg" aria-live="polite"></span>
            </div>
          </div>
        </form>
        <p class="note">Al enviar el formulario se abrirá la guía. Puedes guardarla en PDF desde el navegador.</p>
      </div>
      <div class="doc">
        <h2>Resumen rápido</h2>
        <p>La guía completa se abre en la página de gracias cuando envíes el formulario.</p>
        <ul>
          <li>Investigación → playbook → estrategia.</li>
          <li>Guiones → producción → publicación.</li>
          <li>Medición → atribución → decisión.</li>
        </ul>
      </div>
    </div>
  </section>
</main>
${footer()}
<script>
(function(){
  var form = document.getElementById('guiaForm');
  var msg = document.getElementById('guiaMsg');
  var btn = form.querySelector('button[type="submit"]');
  form.addEventListener('submit', async function(ev){
    ev.preventDefault();
    var data = new FormData(form);
    if (data.get('web')) return;
    var nombre = String(data.get('nombre') || '').trim();
    var marca = String(data.get('marca') || '').trim();
    var email = String(data.get('email') || '').trim().toLowerCase();
    if (!nombre || !marca || !/^[^@\\s]+@[^@\\s]+\\.[^@\\s]{2,}$/.test(email)) {
      msg.className = 'msg bad';
      msg.textContent = 'Revisa nombre, marca y email.';
      return;
    }
    btn.disabled = true;
    msg.className = 'msg';
    msg.textContent = 'Preparando tu guía…';
    try {
      var r = await fetch('/api/lead', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ nombre: nombre, marca: marca, email: email, origen: 'guia', web: data.get('web') || '', ...Object.fromEntries(['utm_source','utm_medium','utm_campaign','utm_content'].map(function(k){ return [k, new URLSearchParams(location.search).get(k) || '']; })) })
      });
      var d = await r.json().catch(function(){ return {}; });
      if (!r.ok) throw new Error(d.error || 'No se pudo enviar');
      location.href = '/gracias/guia';
    } catch (e) {
      btn.disabled = false;
      msg.className = 'msg bad';
      msg.textContent = e.message || 'No se pudo enviar.';
    }
  });
})();
</script>
<script>${plannerRuntime()}</script>
<script>
(function(){
  var form = document.getElementById('plannerProfile');
  if (!form) return;
  var weeksBox = document.getElementById('plannerWeeks');
  var summary = document.getElementById('plannerSummary');
  var saveNote = document.getElementById('plannerSaveNote');
  var buttons = ['planCsvBtn','planIcsBtn','planPrintBtn','planResetBtn'].map(function(id){ return document.getElementById(id); });
  var names = ['nicho','audiencia','oferta','pilares','objetivo','cta','inicio'];
  var pieces = [];
  var storageKey = 'cf_planner_20_v1';
  function node(tag, className, text){
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function defaultDate(){
    var d = new Date();
    var add = (8 - d.getDay()) % 7 || 7;
    d.setDate(d.getDate() + add);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
  }
  function profile(){
    var out = {};
    names.forEach(function(name){ out[name] = String(form.elements[name].value || '').trim(); });
    return out;
  }
  function persist(message){
    try {
      localStorage.setItem(storageKey, JSON.stringify({ version: 1, profile: profile(), pieces: pieces }));
      saveNote.textContent = message || 'Borrador guardado en este dispositivo.';
    } catch (_) {
      saveNote.textContent = 'El navegador no permite guardar el borrador. Descárgalo antes de salir.';
    }
  }
  function updateSummary(){
    if (!pieces.length) {
      summary.textContent = 'Todavía no hay un plan generado.';
      buttons.forEach(function(b){ b.disabled = true; });
      return;
    }
    var counts = {};
    pieces.forEach(function(p){ counts[p.etapa] = (counts[p.etapa] || 0) + 1; });
    summary.textContent = pieces.length + ' piezas · 4 semanas · ' + (counts.educar || 0) + ' para educar · ' + (counts.conectar || 0) + ' para conectar · ' + (counts.convertir || 0) + ' para convertir.';
    buttons.forEach(function(b){ b.disabled = false; });
  }
  function field(piece, index, key, labelText, type, options){
    var wrap = node('div','field');
    var label = node('label','',labelText);
    var input;
    if (type === 'select') {
      input = node('select');
      (options || []).forEach(function(pair){
        var option = node('option','',pair[1]);
        option.value = pair[0];
        input.appendChild(option);
      });
    } else {
      input = node('input');
      input.type = type || 'text';
      input.maxLength = key === 'dia' ? 10 : 300;
    }
    input.value = piece[key] || '';
    input.dataset.field = key;
    input.dataset.index = index;
    input.setAttribute('aria-label', labelText + ' del vídeo ' + (index + 1));
    wrap.appendChild(label);
    wrap.appendChild(input);
    return wrap;
  }
  function render(){
    weeksBox.textContent = '';
    if (!pieces.length) {
      weeksBox.appendChild(node('div','planner-empty','Configura tu plan a la izquierda. Podrás cambiar cada día, etapa, tema, hook, CTA y estado antes de exportarlo.'));
      updateSummary();
      return;
    }
    for (var week = 1; week <= 4; week++) {
      var detail = node('details','planner-week');
      detail.open = true;
      var heading = node('summary','', 'Semana ' + week);
      heading.appendChild(node('span','', '5 piezas'));
      detail.appendChild(heading);
      var items = node('div','planner-items');
      pieces.forEach(function(piece, index){
        if (Number(piece.semana) !== week) return;
        var item = node('article','plan-item');
        item.dataset.index = index;
        var head = node('div','plan-item-head');
        head.appendChild(node('strong','', 'Vídeo ' + String(index + 1).padStart(2,'0')));
        head.appendChild(node('span','chip', piece.formato || 'contenido'));
        item.appendChild(head);
        item.appendChild(field(piece,index,'dia','Día','date'));
        item.appendChild(field(piece,index,'etapa','Etapa','select',[['educar','Educar'],['conectar','Conectar'],['convertir','Convertir']]));
        item.appendChild(field(piece,index,'tema','Tema','text'));
        item.appendChild(field(piece,index,'hook','Hook','text'));
        item.appendChild(field(piece,index,'cta','CTA','text'));
        item.appendChild(field(piece,index,'estado','Estado','select',[['planificado','Planificado'],['grabado','Grabado'],['editing','En edición'],['programado','Programado'],['publicado','Publicado']]));
        items.appendChild(item);
      });
      detail.appendChild(items);
      weeksBox.appendChild(detail);
    }
    updateSummary();
  }
  form.addEventListener('submit', function(ev){
    ev.preventDefault();
    if (!form.reportValidity()) return;
    var next = planBuild(profile());
    if (next.length !== 20) {
      saveNote.textContent = 'Revisa los campos: necesitamos nicho, audiencia, oferta, pilares y fecha.';
      return;
    }
    pieces = next;
    render();
    persist('Plan generado y guardado en este dispositivo.');
    document.getElementById('plannerSummary').scrollIntoView({ block: 'start' });
  });
  weeksBox.addEventListener('input', function(ev){
    var input = ev.target;
    if (!input.dataset || input.dataset.index === undefined) return;
    var index = Number(input.dataset.index);
    if (!pieces[index]) return;
    pieces[index][input.dataset.field] = input.value;
    updateSummary();
    persist();
  });
  weeksBox.addEventListener('change', function(ev){
    var input = ev.target;
    if (!input.dataset || input.dataset.index === undefined) return;
    var index = Number(input.dataset.index);
    if (!pieces[index]) return;
    pieces[index][input.dataset.field] = input.value;
    updateSummary();
    persist();
  });
  form.addEventListener('input', function(){ persist(); });
  function download(name, content, type){
    var blob = new Blob([content], { type: type });
    var url = URL.createObjectURL(blob);
    var a = node('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
  }
  document.getElementById('planCsvBtn').addEventListener('click', function(){
    if (pieces.length) download('plan-20-videos.csv', planCsv(pieces), 'text/csv;charset=utf-8');
  });
  document.getElementById('planIcsBtn').addEventListener('click', function(){
    if (pieces.length) download('plan-20-videos.ics', planIcs(profile(), pieces), 'text/calendar;charset=utf-8');
  });
  document.getElementById('planPrintBtn').addEventListener('click', function(){ if (pieces.length) window.print(); });
  document.getElementById('planResetBtn').addEventListener('click', function(){
    if (!window.confirm('¿Borrar este borrador y empezar de nuevo?')) return;
    pieces = [];
    try { localStorage.removeItem(storageKey); } catch (_) {}
    form.reset();
    form.elements.inicio.value = defaultDate();
    render();
    saveNote.textContent = 'Borrador eliminado. Puedes crear un plan nuevo.';
  });
  form.elements.inicio.value = defaultDate();
  try {
    var saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (saved && saved.profile) {
      names.forEach(function(name){ if (saved.profile[name] !== undefined && form.elements[name]) form.elements[name].value = saved.profile[name]; });
      if (Array.isArray(saved.pieces)) pieces = saved.pieces.filter(function(p){ return p && typeof p === 'object'; }).slice(0,20);
      if (pieces.length) saveNote.textContent = 'Borrador recuperado de este dispositivo.';
    }
  } catch (_) {
    saveNote.textContent = 'No se pudo recuperar el borrador anterior. Puedes crear uno nuevo.';
  }
  render();
})();
</script>
</body></html>`;
}

const QUIZ_DATA = [
  { id: "investigar", title: "Investigar el nicho", questions: [
    "¿Tienes 5 referentes reales en tu nicho y sabes qué funciona en ellos?",
    "¿Sabes qué pregunta tu audiencia una y otra vez?"
  ]},
  { id: "guionizar", title: "Guionizar", questions: [
    "¿Puedes escribir un guion con tu voz y un solo CTA?",
    "¿Tienes un banco de hooks y CTAs propio?"
  ]},
  { id: "editar", title: "Editar", questions: [
    "¿Tu edición sostiene la atención o solo aplica subtítulos?",
    "¿Puedes producir tu volumen mensual sin que la calidad baje?"
  ]},
  { id: "calendarizar", title: "Calendarizar", questions: [
    "¿Tienes un calendario por quincena?",
    "¿Sabes qué toca grabar cada día sin improvisar?"
  ]},
  { id: "publicar", title: "Publicar", questions: [
    "¿Publicas sin depender de tu ánimo?",
    "¿El calendario sale completo aunque tengas mala semana?"
  ]},
  { id: "medir", title: "Medir performance", questions: [
    "¿Sabes qué retiene y qué se cae?",
    "¿Comparas por quincena y por pieza, no por sensación?"
  ]},
  { id: "atribuir", title: "Atribuir", questions: [
    "¿Puedes decir qué vídeo trajo un contacto real?",
    "¿Cada pieza lleva su link o keyword de captación?"
  ]}
];

function diagnosticoPage() {
  return `${funnelHead("¿Cuál es tu eslabón débil?", "Diagnóstico de contenido en 14 preguntas.", { robots: "noindex,follow" })}
<header class="diagnostic-nav"><a class="brand" href="/recursos">${LOGO_SVG} content.fuel</a></header>
<main class="diagnostic">
  <div class="quiz-wrap">
    <h1 class="diagnostic-intro">¿Cuál es tu eslabón débil?</h1>
    <div class="diagnostic-progress">
      <div id="quizMeter" class="diagnostic-meter" aria-hidden="true">${LOGO_SVG}</div>
      <div class="diagnostic-track"><div id="quizSegments" class="diagnostic-segments" aria-hidden="true">${Array.from({length:7},()=>'<i></i>').join('')}</div>
      <p id="quizStatus" aria-live="polite">Investigación · Pregunta 1 de 14</p></div>
    </div>
    <div id="quizBox" class="quiz-question">
      <h2 id="quizTitle" tabindex="-1">Preparando…</h2>
      <div class="quiz-answers" id="quizAnswers"></div>
      <button id="quizBack" class="quiz-back" type="button" hidden>← Anterior</button>
    </div>
    <details class="quiz-help"><summary>Cómo se calcula</summary><p>Cada eslabón tiene dos preguntas. Cada respuesta suma 0, 1 o 2 puntos. El eslabón con menor puntuación indica dónde empezar.</p></details>
    <div id="quizResult" class="quiz-result" hidden></div>
  </div>
</main>
${footer()}
<script>
const QUIZ = ${JSON.stringify(QUIZ_DATA)};
const RESULTADOS = {
  investigar: { titulo: 'Investigar el nicho', accion: 'Empieza con 5 referentes y 10 vídeos top de cada uno. Sin esto, cualquier guion es a ciegas.' },
  guionizar: { titulo: 'Guionizar', accion: 'Escribe un guion único con un solo CTA antes de grabar la próxima pieza.' },
  editar: { titulo: 'Editar', accion: 'Sube la retención en los primeros 3 s antes de añadir más efectos.' },
  calendarizar: { titulo: 'Calendarizar', accion: 'Planifica la quincena antes de grabar el primer vídeo.' },
  publicar: { titulo: 'Publicar', accion: 'Fija un día de publicación y no lo muevas.' },
  medir: { titulo: 'Medir performance', accion: 'Compara esta quincena con la anterior antes de decidir qué repetir.' },
  atribuir: { titulo: 'Atribuir', accion: 'Añade link con UTM a cada pieza antes de publicar.' }
};
(function(){
  var idx = 0, answers = {}, scores = {}, debil = '', changing = false;
  var box = document.getElementById('quizBox');
  var resultBox = document.getElementById('quizResult');
  function progreso() {
    var status = document.getElementById('quizStatus');
    var segments = document.getElementById('quizSegments');
    var back = document.getElementById('quizBack');
    var meter = document.getElementById('quizMeter');
    if (meter && meter.style && meter.style.setProperty) meter.style.setProperty('--needle', (-180 + 180 * Math.min(idx, total) / total) + 'deg');
    var group = Math.min(6, Math.floor(idx / 2));
    if (status) status.textContent = QUIZ[group].title + ' · Pregunta ' + Math.min(idx + 1, total) + ' de ' + total;
    if (segments && segments.children) Array.from(segments.children).forEach(function(el, i){
      el.className = idx >= total || i < group ? 'done' : i === group ? 'active' : '';
    });
    if (back) back.hidden = idx === 0;
  }
  var back = document.getElementById('quizBack');
  if (back && back.addEventListener) back.addEventListener('click', function(){ if (idx > 0 && !changing) { idx--; pintar(); } });
  var total = QUIZ.reduce(function(acc, g){ return acc + g.questions.length; }, 0);
  function pintar() {
    if (idx >= total) { terminar(); return; }
    var pos = 0;
    for (var g = 0; g < QUIZ.length; g++) {
      if (pos + QUIZ[g].questions.length > idx) {
        var gi = g, qi = idx - pos;
        document.getElementById('quizTitle').textContent = QUIZ[gi].questions[qi];
        var cont = document.getElementById('quizAnswers');
        cont.innerHTML = '';
        [['0','No lo tengo'],['1','A medias'],['2','Sí, lo tengo']].forEach(function(o){
          var b = document.createElement('button');
          b.type = 'button';
          b.textContent = o[1];
          if (answers[QUIZ[gi].id] && answers[QUIZ[gi].id][qi] === Number(o[0])) b.className = 'selected';
          b.addEventListener('click', function(){ responder(gi, qi, Number(o[0]), b); });
          cont.appendChild(b);
        });
        progreso();
        if (cont.animate && typeof matchMedia === 'function' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
          var title = document.getElementById('quizTitle');
          [title, cont].forEach(function(el){el.animate([{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'translateY(0)'}],{duration:250,easing:'ease-out'});});
        }
        return;
      }
      pos += QUIZ[g].questions.length;
    }
  }
  function responder(gi, qi, val, button) {
    if (changing) return;
    changing = true;
    answers[QUIZ[gi].id] = answers[QUIZ[gi].id] || [];
    answers[QUIZ[gi].id][qi] = val;
    function advance(){idx++; changing=false; pintar();}
    if (button && button.classList && typeof matchMedia === 'function' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      Array.from(document.getElementById('quizAnswers').children).forEach(function(b){b.classList.toggle('selected', b === button);b.disabled=true;});
      setTimeout(advance, 180);
    } else advance();
  }
  async function terminar() {
    progreso();
    var scoresObj = {};
    QUIZ.forEach(function(g){
      var arr = answers[g.id] || [0, 0];
      scoresObj[g.id] = Number(arr[0] || 0) + Number(arr[1] || 0);
    });
    scores = scoresObj;
    var keys = Object.keys(scoresObj);
    debil = keys.reduce(function(a, b){ return scoresObj[b] <= scoresObj[a] ? b : a; }, keys[0]);
    var res = RESULTADOS[debil] || { titulo: 'Diagnóstico', accion: 'Revisa tu contenido con un sistema real.' };
    var html = '';
    html += '<h2>Tu eslabón más flojo</h2>';
    html += '<p><strong>' + res.titulo + '</strong></p>';
    html += '<p>' + res.accion + '</p>';
    html += '<div class="result-bars diagnostic-results">';
    QUIZ.forEach(function(g){
      var score = scoresObj[g.id];
      var max = g.questions.length * 2;
      var pct = Math.round((score / max) * 100);
      html += '<div class="result-bar"><span>' + g.title + '</span><i><b style="width:' + pct + '%"></b></i><span>' + score + '/' + max + '</span></div>';
    });
    html += '</div>';
    html += '<div class="row"><a class="cta accent" href="/vsl/demo">Ver la demo</a><a class="cta ghost" href="/recursos">No quiero seguir</a></div>';
    resultBox.hidden = false;
    resultBox.innerHTML = html;
    box.hidden = true;
    var resultadoGuardado = false;
    try {
      sessionStorage.setItem('cf_quiz_result', JSON.stringify({
        titulo: res.titulo,
        accion: res.accion,
        detalle: QUIZ.map(function(g){ return { titulo: g.title, score: scoresObj[g.id], max: g.questions.length * 2 }; })
      }));
      resultadoGuardado = true;
    } catch (_) {}
    try {
      var qs = new URLSearchParams(location.search);
      var response = await fetch('/api/public/quiz', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          answers: answers,
          scores: scoresObj,
          debil: debil,
          utm_source: qs.get('utm_source') || '',
          utm_medium: qs.get('utm_medium') || '',
          utm_campaign: qs.get('utm_campaign') || '',
          utm_content: qs.get('utm_content') || ''
        })
      });
      if (!response.ok) throw new Error('No se pudo registrar el diagnóstico');
      if (resultadoGuardado) location.href = '/gracias/quiz';
    } catch (_) {
      var aviso = document.createElement('p');
      aviso.className = 'note';
      aviso.textContent = 'Aquí tienes tu resultado. No hemos podido guardar el diagnóstico, pero puedes consultarlo en esta página.';
      resultBox.appendChild(aviso);
    }
  }
  pintar();
})();
</script>
</body></html>`;
}

function muestraPage() {
  return `${funnelHead("7 guiones con tu voz", "Una muestra real del motor: 7 guiones + playbook. Motor genera, humano revisa antes de enviar.", { robots: "noindex,follow" })}
${nav("/vsl/demo", "Ver la demo")}
<main>
  <section class="hero">
    <div class="shell hero-grid">
      <div>
        <h1 class="hero-title">7 guiones con tu voz</h1>
        <p class="hero-sub">Pruébalo ahora mismo: un playbook y 7 guiones en bruto con tus palabras, editables. Y si quieres la versión revisada por una persona, te la preparamos.</p>
        <div class="row">
          <a class="cta accent" href="#borrador">Generar mi borrador</a>
          <a class="cta ghost" href="#form">Quiero la muestra revisada</a>
        </div>
        <div class="hero-tags">
          <span class="tag">${ico("usuario", 14)} revisión humana</span>
          <span class="tag">${ico("rayo", 14)} motor + playbook</span>
          <span class="tag">${ico("check", 14)} borrador sin registro</span>
        </div>
      </div>
      <div class="panel">
        <div class="panel-title">Qué recibirás</div>
        <div class="panel-row"><b>Ahora</b><span class="sp"></span><span class="chip">playbook + 7 guiones editables</span></div>
        <div class="panel-row"><b>7 guiones revisados</b><span class="sp"></span><span class="chip">educar / conectar / convertir</span></div>
        <div class="panel-row"><b>Playbook</b><span class="sp"></span><span class="chip">5 temas · 5 hooks · 3 CTAs</span></div>
        <div class="panel-row"><b>Enfoque</b><span class="sp"></span><span class="chip">qué haríamos distinto</span></div>
      </div>
    </div>
  </section>

  <section class="block pb-section" id="borrador" data-od-id="muestra-borrador">
    <div class="shell">
      <div class="planner-heading">
        <div class="num">Herramienta gratuita · sin registro</div>
        <h2 class="block-title">Tu playbook y 7 guiones, en bruto y ya</h2>
        <p class="block-sub">Dos líneas y sale un primer borrador con tus propias palabras. Está hecho con plantillas, así que es un punto de partida: toca cualquier frase y ponla a tu voz. Todo ocurre en tu navegador y no enviamos nada.</p>
      </div>
      <div class="pb-layout">
        <aside class="form-card pb-brief no-print" aria-label="Datos para el borrador">
          <form id="pbForm">
            <div class="field">
              <label for="pbOferta">Qué vendes o en qué ayudas</label>
              <input id="pbOferta" type="text" maxlength="160" placeholder="asesoría fiscal para autónomos">
            </div>
            <div class="field">
              <label for="pbAudiencia">A quién te diriges</label>
              <input id="pbAudiencia" type="text" maxlength="120" placeholder="autónomos que facturan más de 60k">
            </div>
            <div class="field">
              <label for="pbObjetivo">Qué quieres conseguir</label>
              <select id="pbObjetivo">
                <option value="contacto">Contactos (comentarios y DM)</option>
                <option value="visibilidad">Visibilidad (que me conozcan)</option>
                <option value="llamada">Llamadas (reservas)</option>
                <option value="venta">Ventas</option>
              </select>
            </div>
            <div class="field">
              <label for="pbCta">Acción que pides ahora <small>(opcional)</small></label>
              <input id="pbCta" type="text" maxlength="160" placeholder="Comenta INFO y te escribo">
            </div>
            <div class="field">
              <label for="pbPreguntas">3 preguntas que te hace tu audiencia <small>(opcional)</small></label>
              <textarea id="pbPreguntas" maxlength="600" placeholder="Una por línea"></textarea>
            </div>
            <div>
              <button class="btn accent" type="submit">Generar mi borrador</button>
            </div>
            <span class="msg" id="pbMsg" aria-live="polite"></span>
          </form>
          <p class="note">No enviamos nada: estos datos solo se usan aquí para montar el borrador.</p>
        </aside>
        <div id="pbDraftWrap">
          <div id="pbEmpty" class="planner-empty">Rellena las dos primeras líneas y pulsa <strong>Generar mi borrador</strong>. Verás 5 temas, 5 hooks, 3 CTAs y 7 guiones listos para editar.</div>
          <div id="pbDraft" hidden></div>
          <p class="planner-save-note no-print" id="pbSaveNote" aria-live="polite"></p>
        </div>
      </div>
    </div>
  </section>

  <section class="block">
    <div class="shell grid-2">
      <div class="form-card" id="form">
        <h2 style="font-family:Helvetica,Arial,sans-serif;font-size:24px;font-weight:700;margin:0 0 12px;">Pide la versión revisada por una persona</h2>
        <form id="muestraForm" data-origen="muestra">
          <div class="form-grid">
            <div class="field">
              <label for="mnombre">Tu nombre</label>
              <input id="mnombre" name="nombre" type="text" maxlength="80" autocomplete="name" required>
            </div>
            <div class="field">
              <label for="memail">Tu email</label>
              <input id="memail" name="email" type="email" maxlength="160" autocomplete="email" autocapitalize="none" required>
            </div>
            <div class="field">
              <label for="mmarca">Nicho o sector</label>
              <input id="mmarca" name="marca" type="text" maxlength="120" autocomplete="organization" required>
            </div>
            <div class="field">
              <label for="mperfil">Perfil público principal</label>
              <input id="mperfil" name="perfil" type="text" maxlength="120" placeholder="@tumarca o canal de YouTube" required>
            </div>
            <fieldset class="form-group">
              <legend>Tu mensaje</legend>
              <div class="form-grid">
                <div class="field" style="grid-column:1 / -1;">
                  <label for="moferta">Tu oferta o producto</label>
                  <input id="moferta" name="oferta" type="text" maxlength="200" required>
                </div>
                <div class="field" style="grid-column:1 / -1;">
                  <label for="maudiencia">A quién te diriges</label>
                  <input id="maudiencia" name="audiencia" type="text" maxlength="200" required>
                </div>
                <div class="field">
                  <label for="mobjetivo">Objetivo principal</label>
                  <select id="mobjetivo" name="objetivo" required>
                    <option value="">Elige una opción</option>
                    <option value="visibilidad">Visibilidad</option>
                    <option value="contacto">Contacto</option>
                    <option value="llamada">Llamada</option>
                    <option value="venta">Venta</option>
                  </select>
                </div>
                <div class="field">
                  <label for="mcta">CTA que usas ahora</label>
                  <input id="mcta" name="cta" type="text" maxlength="200" placeholder="Comenta, escribe por DM, reserva…" required>
                </div>
              </div>
            </fieldset>
            <fieldset class="form-group">
              <legend>Para afinar más <span style="font-family:Inter,Arial,sans-serif;font-size:13px;font-weight:400;">(opcional)</span></legend>
              <div class="form-grid">
                <div class="field" style="grid-column:1 / -1;">
                  <label for="mpreguntas">3 preguntas que te hace tu audiencia</label>
                  <textarea id="mpreguntas" name="preguntas" maxlength="1000" placeholder="Una por línea"></textarea>
                </div>
                <div class="field" style="grid-column:1 / -1;">
                  <label for="mreferentes">3 referentes que admiras</label>
                  <textarea id="mreferentes" name="referentes" maxlength="600" placeholder="Uno por línea"></textarea>
                </div>
                <div class="field">
                  <label for="mgrabacion">Cómo grabas hoy</label>
                  <textarea id="mgrabacion" name="grabacion" maxlength="600"></textarea>
                </div>
                <div class="field">
                  <label for="mprobado">Qué has probado antes</label>
                  <textarea id="mprobado" name="probado" maxlength="600"></textarea>
                </div>
              </div>
            </fieldset>
            <input type="hidden" name="web" tabindex="-1" autocomplete="off">
            <div class="form-actions">
              <button type="submit" class="btn accent">Quiero la muestra</button>
              <span class="msg" id="muestraMsg" aria-live="polite"></span>
            </div>
          </div>
        </form>
        <p class="note">Una muestra por email. Usamos estos datos solo para prepararla. Sin scraping automático de perfiles externos.</p>
      </div>
      <div class="panel">
        <div class="panel-title">Cómo funciona</div>
        <p>El motor genera un borrador con tus datos. Una persona lo revisa antes de enviártelo. Si falta información, queda dicho en la entrega; no lo inventamos.</p>
        <p class="note">Recibirás un enlace con tu playbook y tus 7 guiones cuando estén revisados. Nada de countdown ni falsa urgencia.</p>
      </div>
    </div>
  </section>
</main>
${footer()}
<script>${playRuntime()}</script>
<script>
(function(){
  var form = document.getElementById('pbForm');
  if (!form) return;
  var storageKey = 'cf_playbook_v1';
  var brief = { oferta:'', audiencia:'', objetivo:'contacto', cta:'', preguntas:'' }, draft = null, edited = false;
  var draftEl = document.getElementById('pbDraft');
  var emptyEl = document.getElementById('pbEmpty');
  var msg = document.getElementById('pbMsg');
  var note = document.getElementById('pbSaveNote');
  var saveTimer = 0, msgTimer = 0;
  var nbsp = String.fromCharCode(160), lf = String.fromCharCode(10), cr = String.fromCharCode(13);
  var fields = ['titulo','hook','promesa','desarrollo','payoff','cta'];
  var faseLabel = { educar:'Educar', conectar:'Conectar', convertir:'Convertir' };
  function node(tag, className, text){
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function btn(label, style, handler, id){
    var b = node('button', 'btn ' + style, label);
    b.type = 'button';
    if (id) b.id = id;
    b.addEventListener('click', handler);
    return b;
  }
  function show(text, bad){
    msg.textContent = text;
    msg.className = bad ? 'msg bad' : 'msg';
    clearTimeout(msgTimer);
    msgTimer = setTimeout(function(){ msg.textContent = ''; }, 8000);
  }
  function readBrief(){
    brief = {
      oferta: document.getElementById('pbOferta').value.trim(),
      audiencia: document.getElementById('pbAudiencia').value.trim(),
      objetivo: document.getElementById('pbObjetivo').value,
      cta: document.getElementById('pbCta').value.trim(),
      preguntas: document.getElementById('pbPreguntas').value.trim()
    };
  }
  function writeBrief(){
    document.getElementById('pbOferta').value = brief.oferta;
    document.getElementById('pbAudiencia').value = brief.audiencia;
    document.getElementById('pbObjetivo').value = brief.objetivo;
    document.getElementById('pbCta').value = brief.cta;
    document.getElementById('pbPreguntas').value = brief.preguntas;
  }
  function persist(){
    clearTimeout(saveTimer);
    try {
      localStorage.setItem(storageKey, JSON.stringify({ version: 1, brief: brief, draft: draft, edited: edited }));
      note.textContent = 'Borrador guardado solo en este dispositivo.';
    } catch (_) {
      note.textContent = 'El navegador no permite guardar: descarga el borrador antes de salir.';
    }
  }
  function setPath(path, value){
    var parts = path.split('.');
    var target = draft;
    for (var i = 0; i < parts.length - 1; i++) target = target[parts[i]];
    target[parts[parts.length - 1]] = value;
  }
  function editable(path, text, label, multi){
    var el = node('div','pb-edit', text);
    el.id = 'pb_' + path.split('.').join('_');
    el.setAttribute('contenteditable','true');
    el.setAttribute('role','textbox');
    el.setAttribute('aria-label', label);
    el.setAttribute('aria-multiline', multi ? 'true' : 'false');
    el.setAttribute('spellcheck','false');
    el.setAttribute('data-path', path);
    el.addEventListener('input', function(){
      var value = el.innerText.split(nbsp).join(' ').split(cr).join('');
      setPath(path, value);
      edited = true;
      var live = draftEl.querySelector('[data-live="' + path + '"]');
      if (live) live.textContent = value.trim();
      clearTimeout(saveTimer);
      saveTimer = setTimeout(persist, 300);
    });
    el.addEventListener('keydown', function(ev){
      if (ev.key !== 'Enter') return;
      ev.preventDefault();
      if (multi) document.execCommand('insertLineBreak');
      else el.blur();
    });
    el.addEventListener('paste', function(ev){
      ev.preventDefault();
      var text = ev.clipboardData ? ev.clipboardData.getData('text') : '';
      document.execCommand('insertText', false, multi ? text : text.split(lf).join(' ').split(cr).join(''));
    });
    return el;
  }
  function listCard(title, path, items){
    var card = node('article','pb-card');
    card.appendChild(node('h3','',title));
    items.forEach(function(item, i){
      var row = node('div','pb-item');
      row.appendChild(node('i','', String(i + 1)));
      row.appendChild(editable(path + '.' + i, item, title + ' ' + (i + 1), false));
      card.appendChild(row);
    });
    return card;
  }
  function scriptField(path, label, text, multi){
    var wrap = node('div','pb-field');
    wrap.appendChild(node('span','', label));
    wrap.appendChild(editable(path, text, label, multi));
    return wrap;
  }
  function copyText(text, ok){
    function fallback(){
      var area = node('textarea');
      area.value = text;
      area.setAttribute('readonly','');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      var copied = false;
      try { copied = document.execCommand('copy'); } catch (_) { copied = false; }
      area.remove();
      if (copied) ok(); else show('No se pudo copiar solo: selecciona el texto y cópialo a mano.', true);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fallback);
    else fallback();
  }
  function copyAll(){ copyText(playText(draft), function(){ show('Borrador copiado: pégalo donde quieras.'); }); }
  function copyScript(i){ copyText(playScriptText(draft.guiones[i]), function(){ show('Guion ' + (i + 1) + ' copiado para el teleprompter.'); }); }
  function download(){
    var blob = new Blob([playText(draft)], { type:'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = node('a');
    a.href = url;
    a.download = 'playbook-7-guiones.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
  }
  function openAllScripts(){
    Array.prototype.forEach.call(draftEl.querySelectorAll('.pb-script'), function(item){ item.open = true; });
  }
  function printDraft(){
    openAllScripts();
    window.print();
  }
  function reset(){
    if (!window.confirm('¿Borrar el borrador guardado en este navegador?')) return;
    draft = null;
    edited = false;
    brief = { oferta:'', audiencia:'', objetivo:'contacto', cta:'', preguntas:'' };
    writeBrief();
    try { localStorage.removeItem(storageKey); } catch (_) {}
    render();
    note.textContent = 'Borrador eliminado de este dispositivo.';
    show('');
  }
  function askReviewed(){
    var carried = { moferta: draft.brief.oferta, maudiencia: draft.brief.audiencia, mpreguntas: draft.brief.preguntas, mcta: draft.brief.cta || draft.playbook.ctas[0] };
    Object.keys(carried).forEach(function(id){
      var el = document.getElementById(id);
      if (el && !el.value.trim()) el.value = carried[id];
    });
    var objetivo = document.getElementById('mobjetivo');
    if (objetivo && !objetivo.value) objetivo.value = draft.brief.objetivo;
    document.getElementById('form').scrollIntoView({ block:'start' });
    var nombre = document.getElementById('mnombre');
    if (nombre) nombre.focus({ preventScroll:true });
    var formMsg = document.getElementById('muestraMsg');
    formMsg.className = 'msg';
    formMsg.textContent = 'Hemos traído los datos de tu borrador. Completa nombre y email y lo revisa una persona.';
  }
  function render(){
    draftEl.textContent = '';
    var has = !!draft;
    draftEl.hidden = !has;
    emptyEl.hidden = has;
    if (!has) return;
    var head = node('div','pb-summary');
    head.appendChild(node('span','chip accent', 'objetivo: ' + draft.brief.objetivo));
    head.appendChild(node('span','chip', 'para ' + (playAudience(draft.brief.audiencia) || draft.brief.audiencia)));
    head.appendChild(node('span','chip', 'keyword: ' + draft.keyword));
    draftEl.appendChild(head);
    var bar = node('div','planner-toolbar no-print');
    bar.appendChild(btn('Copiar todo', 'sec', copyAll, 'pbCopy'));
    bar.appendChild(btn('Descargar .txt', 'sec', download, 'pbDownload'));
    bar.appendChild(btn('Guardar en PDF', 'sec', printDraft, 'pbPrint'));
    bar.appendChild(btn('Borrar borrador', 'sec', reset, 'pbResetBtn'));
    draftEl.appendChild(bar);
    draftEl.appendChild(node('h2','block-title','1. Tu playbook'));
    var grid = node('div','pb-grid');
    grid.appendChild(listCard('5 temas','playbook.temas', draft.playbook.temas));
    grid.appendChild(listCard('5 hooks','playbook.hooks', draft.playbook.hooks));
    grid.appendChild(listCard('3 CTAs','playbook.ctas', draft.playbook.ctas));
    draftEl.appendChild(grid);
    var hueco = node('article','pb-card');
    hueco.appendChild(node('h3','','El hueco de contenido'));
    hueco.appendChild(editable('playbook.hueco', draft.playbook.hueco, 'Hueco de contenido', true));
    draftEl.appendChild(hueco);
    draftEl.appendChild(node('h2','block-title','2. Tus 7 guiones'));
    draftEl.appendChild(node('p','block-sub','Cada pieza tiene una función y un solo CTA. Toca cualquier frase para ponerla a tu voz.'));
    draft.guiones.forEach(function(g, i){
      var item = node('details','pb-script');
      item.open = i === 0;
      item.id = 'pbScript' + (i + 1);
      var summary = node('summary');
      summary.appendChild(node('span','chip' + (g.fase === 'convertir' ? ' accent' : ''), faseLabel[g.fase] || g.fase));
      var title = node('strong','', g.titulo);
      title.setAttribute('data-live', 'guiones.' + i + '.titulo');
      summary.appendChild(title);
      item.appendChild(summary);
      var body = node('div','pb-body');
      body.appendChild(scriptField('guiones.' + i + '.titulo', 'Título', g.titulo, false));
      body.appendChild(scriptField('guiones.' + i + '.hook', 'Hook', g.hook, true));
      body.appendChild(scriptField('guiones.' + i + '.promesa', 'Promesa', g.promesa, true));
      body.appendChild(scriptField('guiones.' + i + '.desarrollo', 'Desarrollo (guía para grabar)', g.desarrollo, true));
      body.appendChild(scriptField('guiones.' + i + '.payoff', 'Payoff', g.payoff, true));
      body.appendChild(scriptField('guiones.' + i + '.cta', 'CTA', g.cta, true));
      var actions = node('div','pb-script-bar no-print');
      actions.appendChild(btn('Copiar guion para el teleprompter', 'sec mini', function(){ copyScript(i); }));
      body.appendChild(actions);
      item.appendChild(body);
      draftEl.appendChild(item);
    });
    draftEl.appendChild(node('h2','block-title','3. Qué añade la versión revisada'));
    var next = node('div','pb-next');
    next.appendChild(node('p','', draft.diferente));
    next.appendChild(node('p','', draft.faltan));
    next.appendChild(btn('Pedir la versión revisada', 'accent no-print', askReviewed, 'pbAsk'));
    draftEl.appendChild(next);
  }
  form.addEventListener('submit', function(ev){
    ev.preventDefault();
    readBrief();
    var error = playValidate(brief);
    if (error) { show(error, true); return; }
    if (draft && edited && !window.confirm('Ya has tocado el borrador. ¿Regenerarlo con los datos nuevos? Perderás tus cambios.')) return;
    draft = playBuild(brief);
    edited = false;
    brief = { oferta: draft.brief.oferta, audiencia: draft.brief.audiencia, objetivo: draft.brief.objetivo, cta: draft.brief.cta, preguntas: draft.brief.preguntas };
    persist();
    render();
    show('Borrador listo. Toca cualquier frase para ponerla a tu voz.');
    if (window.matchMedia && window.matchMedia('(max-width: 980px)').matches) draftEl.scrollIntoView({ block:'start' });
  });
  window.addEventListener('beforeprint', openAllScripts);
  var saved = null;
  try { saved = JSON.parse(localStorage.getItem(storageKey) || 'null'); } catch (_) { saved = null; }
  var restored = playHydrate(saved);
  brief = restored.brief;
  draft = restored.draft;
  edited = restored.edited;
  writeBrief();
  render();
})();
</script>
<script>
(function(){
  var form = document.getElementById('muestraForm');
  var msg = document.getElementById('muestraMsg');
  var btn = form.querySelector('button[type="submit"]');
  form.addEventListener('submit', async function(ev){
    ev.preventDefault();
    var data = new FormData(form);
    if (data.get('web')) return;
    var val = function(name){ return String(data.get(name) || '').trim(); };
    var nombre = val('nombre');
    var email = val('email').toLowerCase();
    var marca = val('marca');
    if (!nombre || !marca || !/^[^@\\s]+@[^@\\s]+\\.[^@\\s]{2,}$/.test(email)) {
      msg.className = 'msg bad';
      msg.textContent = 'Revisa nombre, nicho y email.';
      return;
    }
    btn.disabled = true;
    msg.className = 'msg';
    msg.textContent = 'Enviando…';
    try {
      var qs = new URLSearchParams(location.search);
      var r = await fetch('/api/public/muestra', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          nombre: nombre,
          email: email,
          marca: marca,
          inputs: {
            perfil: val('perfil'),
            oferta: val('oferta'),
            audiencia: val('audiencia'),
            objetivo: val('objetivo'),
            cta: val('cta'),
            preguntas: val('preguntas'),
            referentes: val('referentes'),
            grabacion: val('grabacion'),
            probado: val('probado')
          },
          utm_source: qs.get('utm_source') || '',
          utm_medium: qs.get('utm_medium') || '',
          utm_campaign: qs.get('utm_campaign') || '',
          utm_content: qs.get('utm_content') || '',
          web: val('web')
        })
      });
      var d = await r.json().catch(function(){ return {}; });
      if (!r.ok) throw new Error(d.error || 'No se pudo enviar');
      location.href = '/gracias/muestra';
    } catch (e) {
      btn.disabled = false;
      msg.className = 'msg bad';
      msg.textContent = e.message || 'No se pudo enviar.';
    }
  });
})();
</script>
</body></html>`;
}

function vslLlamada(appointmentUrl) {
  const url = appointmentUrl || "";
  return `${funnelHead("Vemos si encaja", "30 minutos, tu caso concreto y precio sin esconderlo.", { robots: "noindex,follow" })}
${nav("/diagnostico", "Ver mi eslabón débil")}
<main>
  <section class="hero">
    <div class="shell hero-grid">
      <div>
        <h1 class="hero-title">Vemos si encaja</h1>
        <p class="hero-sub">30 minutos, tu caso concreto y precio sin esconderlo.</p>
        <div class="row">
          ${url ? `<a class="cta accent" href="${url}" target="_blank" rel="noopener noreferrer">Reservar llamada de encaje</a>` : `<a class="cta accent" href="#contacto">Solicitar una llamada</a>`}
          <a class="cta ghost" href="/vsl/demo">Ver la demo</a>
        </div>
        <div class="hero-tags">
          <span class="tag">${ico("check", 14)} no es diagnóstico</span>
          <span class="tag">${ico("usuario", 14)} tu caso real</span>
          <span class="tag">${ico("dinero", 14)} precio sin esconder</span>
        </div>
      </div>
      ${videoPlaceholder("llamada", "VSL llamada", "30-45 s explicando qué pasa en la llamada de encaje.")}
    </div>
  </section>

  <section class="block">
    <div class="shell grid-2">
      <div class="card">
        <div class="num">01</div>
        <h3>Miramos tu contenido actual</h3>
        <p>Qué publicas, qué funciona y qué eslabón te falta.</p>
      </div>
      <div class="card">
        <div class="num">02</div>
        <h3>Identificamos tu eslabón débil</h3>
        <p>De los 7 eslabones, cuál está frenando el resto.</p>
      </div>
      <div class="card">
        <div class="num">03</div>
        <h3>Te decimos si encaja</h3>
        <p>Sí o no. Sin rodeos y sin falsa urgencia.</p>
      </div>
      <div class="card">
        <div class="num">04</div>
        <h3>Si encaja, primeros 90 días</h3>
        <p>Qué haríamos y qué resultado esperar. Sin promesas vacías.</p>
      </div>
    </div>
  </section>

  <section class="block">
    <div class="shell grid-2">
      <div class="form-card" id="contacto">
        <h2>¿Cómo te contactamos?</h2>
        <form id="llamadaForm" data-origen="llamada">
          <div class="form-grid">
            <div class="field">
              <label for="lnombre">Tu nombre</label>
              <input id="lnombre" name="nombre" type="text" maxlength="80" autocomplete="name" required>
            </div>
            <div class="field">
              <label for="lmarca">Tu marca o nicho</label>
              <input id="lmarca" name="marca" type="text" maxlength="80" autocomplete="organization" required>
            </div>
            <div class="field" style="grid-column:1 / -1;">
              <label for="lemail">Tu email</label>
              <input id="lemail" name="email" type="email" maxlength="160" autocomplete="email" autocapitalize="none" required>
            </div>
            <div class="field" style="grid-column:1 / -1;">
              <label for="linstagram">Tu Instagram, si prefieres que te escribamos por DM</label>
              <input id="linstagram" name="instagram" type="text" maxlength="60" placeholder="@tumarca" autocapitalize="none">
            </div>
            <input type="hidden" name="web" tabindex="-1" autocomplete="off">
            <div class="form-actions">
              <button type="submit" class="btn accent">Quiero que me contactéis</button>
              <span class="msg" id="llamadaMsg" aria-live="polite"></span>
            </div>
          </div>
        </form>
        <p class="note">Te escribiremos para acordar un día y una hora.</p>
      </div>
      <div class="panel">
        <div class="panel-title">Antes de la llamada</div>
        <p>Elige un vídeo que te haya traído consultas y otro que te haya costado grabar. Nos servirán para entender qué te funciona y dónde necesitas ayuda.</p>
      </div>
    </div>
  </section>
</main>
${footer()}
<script>
(function(){
  var form = document.getElementById('llamadaForm');
  var msg = document.getElementById('llamadaMsg');
  var btn = form.querySelector('button[type="submit"]');
  form.addEventListener('submit', async function(ev){
    ev.preventDefault();
    var data = new FormData(form);
    if (data.get('web')) return;
    var nombre = String(data.get('nombre') || '').trim();
    var marca = String(data.get('marca') || '').trim();
    var email = String(data.get('email') || '').trim().toLowerCase();
    if (!nombre || !marca || !/^[^@\\s]+@[^@\\s]+\\.[^@\\s]{2,}$/.test(email)) {
      msg.className = 'msg bad';
      msg.textContent = 'Revisa nombre, marca y email.';
      return;
    }
    btn.disabled = true;
    msg.className = 'msg';
    msg.textContent = 'Preparando…';
    try {
      var r = await fetch('/api/lead', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ nombre: nombre, marca: marca, email: email, instagram: String(data.get('instagram') || '').trim(), origen: 'llamada', web: data.get('web') || '', ...Object.fromEntries(['utm_source','utm_medium','utm_campaign','utm_content'].map(function(k){ return [k, new URLSearchParams(location.search).get(k) || '']; })) })
      });
      var d = await r.json().catch(function(){ return {}; });
      if (!r.ok) throw new Error(d.error || 'No se pudo enviar');
      location.href = '/gracias/llamada';
    } catch (e) {
      btn.disabled = false;
      msg.className = 'msg bad';
      msg.textContent = e.message || 'No se pudo enviar.';
    }
  });
})();
</script>
</body></html>`;
}

function recursosPage() {
  const links = [
    ["/guia-mes", "Guía", "Planifica tus próximos 20 vídeos", "Convierte cuatro preguntas de tus clientes en un mes de contenido."],
    ["/diagnostico", "Diagnóstico", "¿Dónde se atasca tu contenido?", "Responde a 14 preguntas y descubre por dónde empezar a mejorar."],
    ["/muestra", "Muestra", "Pide siete guiones para tu marca", "Cuéntanos qué vendes y a quién. Revisamos los guiones antes de enviártelos."],
    ["/vsl/sistema", "Método", "De la primera idea al contacto", "Recorre los siete pasos que conectan lo que grabas con las consultas que recibes."],
    ["/vsl/demo", "Portal", "Tu quincena por dentro", "Así se organizan los guiones, las grabaciones y las fechas de publicación."],
    ["/vsl/rendimiento", "Medición", "¿Qué vídeo trajo la consulta?", "Aprende a distinguir el alcance de una pieza de las conversaciones que genera."],
    ["/vsl/llamada", "Llamada", "Hablemos de tu caso", "En 30 minutos revisamos tu contenido y vemos qué parte te conviene delegar."]
  ];
  return `${funnelHead("Recursos gratuitos · content.fuel", "Guía mensual, diagnóstico, guiones y herramientas para tu marca personal.")}
${nav("/diagnostico", "Hacer el diagnóstico")}
<main class="shell library">
  <h1>Recursos gratuitos</h1>
  <div class="resource-list">
    ${links.map(([href, kind, title, description], i) => `<a href="${href}">
      <span class="resource-kind">0${i + 1} &nbsp; / &nbsp; ${kind}</span>
      <span><strong>${title}</strong><span class="resource-detail">${description}</span></span>
      <span class="resource-arrow" aria-hidden="true">→</span>
    </a>`).join("")}
  </div>
</main>
${footer()}
</body></html>`;
}

function graciasPage({ tipo, pixelId, ga4Id, appointmentUrl, guiaHtml }) {
  const titles = {
    sistema: "Gracias por ver la VSL sistema",
    demo: "Gracias por ver la demo",
    rendimiento: "Gracias por ver la VSL rendimiento",
    guia: "Tu guía está lista",
    quiz: "Tu diagnóstico está listo",
    muestra: "Gracias, hemos recibido tu solicitud",
    llamada: "Gracias, siguiente paso"
  };
  const body = [];
  if (tipo === "guia") {
    body.push(`<p>La guía completa está justo debajo. Puedes guardarla en PDF o compartir la página con alguien más.</p>`);
    body.push(`<div class="row no-print"><button class="cta accent" type="button" onclick="window.print()">Guardar en PDF</button><a class="cta ghost" href="/recursos">Más recursos gratuitos</a></div>`);
    if (guiaHtml) body.push(guiaHtml);
  } else if (tipo === "quiz") {
    body.push(`<div id="quizThankYouResult" class="quiz-result"><h2>Tu diagnóstico está listo</h2><p>Si el resultado no aparece, vuelve al quiz y completa las 14 preguntas.</p><a class="cta ghost" href="/diagnostico">Volver al diagnóstico</a></div>`);
    body.push(`<div class="row"><a class="cta accent" href="/vsl/demo">Ver la demo</a><a class="cta ghost" href="/recursos">Recursos gratuitos</a></div>`);
  } else if (tipo === "muestra") {
    body.push(`<p>Prepararemos tu muestra y la revisaremos antes de enviártela por email.</p>`);
    body.push(`<div class="row"><a class="cta ghost" href="/vsl/demo">Ver la demo</a><a class="cta ghost" href="/recursos">Recursos gratuitos</a></div>`);
  } else if (tipo === "llamada") {
    body.push(`<p>Hemos recibido tu solicitud. Te escribiremos por Instagram si nos dejaste tu perfil o por correo si solo nos diste tu email.</p>`);
    if (appointmentUrl) body.push(`<div class="row"><a class="cta accent" href="${appointmentUrl}" target="_blank" rel="noopener noreferrer">Reservar en el calendario</a></div>`);
    body.push(`<div class="row"><a class="cta ghost" href="/vsl/demo">Ver la demo</a><a class="cta ghost" href="/diagnostico">Ver mi eslabón débil</a></div>`);
  } else {
    body.push(`<p>Gracias por ver la pieza. Si quieres seguir, aquí tienes el siguiente paso claro.</p>`);
    const next = tipo === "sistema" ? ["/vsl/demo", "Ver el portal"] : ["/vsl/llamada", "Agendar llamada"];
    const secondary = tipo === "sistema" ? ["/diagnostico", "Ver mi eslabón débil"] : (tipo === "demo" ? ["/vsl/rendimiento", "Ver cómo medimos"] : ["/muestra", "Quiero una muestra"]);
    body.push(`<div class="row"><a class="cta accent" href="${next[0]}">${next[1]}</a><a class="cta ghost" href="${secondary[0]}">${secondary[1]}</a></div>`);
  }
  const pixel = pixelId ? `<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixelId}');fbq('track','PageView');</script>` : "";
  const ga4 = ga4Id ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${ga4Id}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${ga4Id}');</script>` : "";
  const track = `<script>
(function(){
  if (location.pathname.indexOf('/gracias/quiz') === 0) {
    try {
      var saved = JSON.parse(sessionStorage.getItem('cf_quiz_result') || 'null');
      var target = document.getElementById('quizThankYouResult');
      if (saved && saved.titulo && target) {
        target.innerHTML = '';
        var resultTitle = document.createElement('h2');
        resultTitle.textContent = 'Tu eslabón más flojo: ' + saved.titulo;
        target.appendChild(resultTitle);
        var action = document.createElement('p');
        action.textContent = saved.accion || '';
        target.appendChild(action);
        var bars = document.createElement('div');
        bars.className = 'result-bars diagnostic-results';
        bars.setAttribute('aria-label', 'Puntuación de los siete eslabones');
        (saved.detalle || []).forEach(function(line){
          var row = document.createElement('div');
          row.className = 'result-bar';
          var label = document.createElement('span');
          label.textContent = line.titulo || '';
          var track = document.createElement('i');
          var fill = document.createElement('b');
          var score = Number(line.score) || 0;
          var max = Number(line.max) || 4;
          fill.style.width = Math.max(0, Math.min(100, Math.round((score / max) * 100))) + '%';
          track.appendChild(fill);
          var value = document.createElement('span');
          value.textContent = score + '/' + max;
          row.appendChild(label);
          row.appendChild(track);
          row.appendChild(value);
          bars.appendChild(row);
        });
        target.appendChild(bars);
      }
    } catch (_) {}
  }
  var key = 'cf_gracias_' + location.pathname;
  if (sessionStorage.getItem(key)) return;
  sessionStorage.setItem(key, '1');
  var eid = 'funnel_' + Date.now().toString(36);
  try {
    if (window.fbq) {
      var ev = (location.pathname.indexOf('/gracias/llamada') === 0 || location.pathname.indexOf('/gracias/muestra') === 0) ? 'CompleteRegistration' : 'Lead';
      fbq('track', ev, {}, { eventID: eid });
    }
    if (window.gtag) gtag('event', 'funnel_conversion', { event_id: eid, tipo: location.pathname.split('/').pop() || '' });
  } catch (_) {}
})();
</script>`;
  return `${funnelHead(titles[tipo] || "Gracias", "Gracias por llegar hasta aquí. Siguiente paso claro, sin presión.", { robots: "noindex,noarchive" })}
${pixel}${ga4}${nav("/vsl/demo", "Ver la demo")}
<main>
  <section class="hero">
    <div class="shell">
      <div class="thank-you">
        <h1>${titles[tipo] || "Gracias"}</h1>
        ${body.join("")}
      </div>
    </div>
  </section>
</main>
${footer()}
${track}
</body></html>`;
}

function funnelEsc(value) {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function muestraResultadoDe(m) {
  if (m && m.resultado && typeof m.resultado === "object") return m.resultado;
  try {
    const parsed = JSON.parse(String(m && m.resultado || "{}"));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch (_) {
    return {};
  }
}

function muestraEntregaPage(m) {
  const r = muestraResultadoDe(m);
  const pb = r.playbook && typeof r.playbook === "object" ? r.playbook : {};
  const list = (value) => Array.isArray(value) ? value.map((x) => String(x ?? "").trim()).filter(Boolean) : [];
  const temas = list(pb.temas), hooks = list(pb.hooks), ctas = list(pb.ctas);
  const guiones = Array.isArray(r.guiones) ? r.guiones.filter((g) => g && typeof g === "object" && !Array.isArray(g)).slice(0, 7) : [];
  const items = (values) => values.map((value) => `<li>${funnelEsc(value)}</li>`).join("");
  return `${funnelHead("Tu muestra de 7 guiones", "Playbook inicial y 7 guiones revisados por una persona.", { robots: "noindex,noarchive" })}
${nav("/vsl/demo", "Ver la demo")}
<main>
  <section class="hero" data-od-id="muestra-hero">
    <div class="shell">
      <div class="thank-you">
        <div class="num">Muestra revisada por una persona</div>
        <h1>Tu muestra: 7 guiones con tu voz</h1>
        <p>Preparada para <strong>${funnelEsc(m.marca || "tu marca")}</strong>. Primero tienes el playbook; después, los 7 guiones y qué haríamos distinto si fueras cliente.</p>
        <div class="row no-print"><button class="cta accent" type="button" onclick="window.print()">Guardar en PDF</button><a class="cta ghost" href="/vsl/demo">Ver el portal por dentro</a></div>
      </div>
    </div>
  </section>

  <section class="block" data-od-id="muestra-playbook">
    <div class="shell">
      <h2 class="block-title">1. Tu playbook inicial</h2>
      <p class="block-sub">Una base para reconocer qué contar, cómo abrir y qué pedir al final de cada pieza.</p>
      <div class="grid-3">
        <article class="doc"><h2>5 temas</h2><ul>${items(temas)}</ul></article>
        <article class="doc"><h2>5 hooks</h2><ul>${items(hooks)}</ul></article>
        <article class="doc"><h2>3 CTAs</h2><ul>${items(ctas)}</ul></article>
      </div>
      <div class="doc" style="margin-top:18px;"><h2>El hueco de contenido</h2><p>${funnelEsc(pb.hueco || "No indicado.")}</p></div>
    </div>
  </section>

  <section class="block" data-od-id="muestra-guiones">
    <div class="shell">
      <h2 class="block-title">2. Tus 7 guiones</h2>
      <p class="block-sub">Cada pieza tiene una función y un solo CTA. Puedes llevarlos directamente al teleprompter.</p>
      ${guiones.map((g, i) => `<article class="doc" style="margin-bottom:18px;" data-od-id="muestra-guion-${i + 1}">
        <div class="num">Guion ${String(i + 1).padStart(2, "0")} · ${funnelEsc(g.fase || "contenido")}</div>
        <h2>${funnelEsc(g.titulo || `Guion ${i + 1}`)}</h2>
        <h3>Hook</h3><p>${funnelEsc(g.hook)}</p>
        <h3>Promesa</h3><p>${funnelEsc(g.promesa)}</p>
        <h3>Desarrollo</h3><p>${funnelEsc(g.desarrollo)}</p>
        <h3>Payoff</h3><p>${funnelEsc(g.payoff)}</p>
        <h3>CTA</h3><p>${funnelEsc(g.cta)}</p>
      </article>`).join("")}
    </div>
  </section>

  <section class="block" data-od-id="muestra-siguiente">
    <div class="shell grid-2">
      <article class="doc"><h2>Qué haríamos distinto si fueras cliente</h2><p>${funnelEsc(r.diferente || "No indicado.")}</p></article>
      <article class="doc"><h2>Qué datos nos faltan para afinar más</h2><p>${funnelEsc(r.faltan || "No indicado.")}</p></article>
    </div>
    <div class="shell" style="margin-top:24px;"><div class="row"><a class="cta accent" href="/vsl/demo">Ver cómo trabajaríamos contigo</a><a class="cta ghost" href="/vsl/llamada">Vemos si encaja</a></div></div>
  </section>
</main>
${footer()}
</body></html>`;
}

function muestraNoDisponiblePage() {
  return `${funnelHead("Muestra no disponible", "Este enlace de muestra no está disponible.", { robots: "noindex,noarchive" })}
${nav("/recursos", "Ver recursos")}
<main><section class="hero"><div class="shell"><div class="thank-you">
  <h1>Este enlace no está disponible</h1>
  <p>Puede que la muestra siga en revisión o que el enlace sea incorrecto. Si ya te hemos enviado uno, revisa que esté completo.</p>
  <div class="row"><a class="cta ghost" href="/recursos">Ver recursos gratuitos</a></div>
</div></div></section></main>
${footer()}
</body></html>`;
}

export {
  vslSistema,
  vslDemo,
  vslRendimiento,
  guiaPage,
  guiaContent,
  diagnosticoPage,
  QUIZ_DATA,
  muestraPage,
  muestraEntregaPage,
  muestraNoDisponiblePage,
  vslLlamada,
  recursosPage,
  graciasPage
};
