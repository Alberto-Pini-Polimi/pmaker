import type { DeckManifest } from "../core/model/deck-manifest";
export const TUTORIAL_MANIFEST: DeckManifest = {
 formatVersion:1,id:"pmaker-guided-tour",title:"PMaker guided tour",slideSize:{width:1280,height:720},
 presenters:[{id:"presenter-alex",name:"Alex Rivera",color:"#4774B4",icon:"A"},{id:"presenter-sam",name:"Sam Lee",color:"#C47A43",icon:"S"}],
 presentation:{overlays:[{id:"slide-counter",type:"slide-counter",enabled:true,bounds:{x:.91,y:.92,width:.07,height:.05},safeMargin:16,format:"current-total",style:{fontFamily:"system",fontSize:16,fontWeight:600,textAlign:"center",textColor:"#FFFFFF",backgroundColor:"#202020",backgroundOpacity:.82,borderColor:"#FFFFFF",borderWidth:0,borderRadius:12,padding:8,shadow:false}}]},
 chapters:[
  {id:"chapter-start",title:"Getting started",slides:[{id:"slide-1",file:"slides/01-welcome.html",title:"Welcome"},{id:"slide-2",file:"slides/02-workspace.html",title:"Workspace"}]},
  {id:"chapter-build",title:"Build your deck",presenterId:"presenter-alex",slides:[{id:"slide-3",file:"slides/03-html-slides.html",title:"HTML, CSS and JS"},{id:"slide-4",file:"slides/04-interactive-demo.html",title:"Interactive demo"},{id:"slide-5",file:"slides/05-structure.html",title:"Chapters and slides"},{id:"slide-6",file:"slides/06-edit-preview.html",title:"Edit and preview"}]},
  {id:"chapter-collaboration",title:"Collaboration",presenterId:"presenter-sam",slides:[{id:"slide-7",file:"slides/07-presenters.html",title:"Presenters"}]},
  {id:"chapter-present",title:"Finish and present",slides:[{id:"slide-8",file:"slides/08-counter.html",title:"Slide counter"},{id:"slide-9",file:"slides/09-present.html",title:"Presentation mode"},{id:"slide-10",file:"slides/10-save-export.html",title:"Save and export"}]}
 ]
};