// LineSplit 0.2.0 | PixInsight PJSR | experimental, relative intensities
// RGB response read approximately from the ASI585MC Pro relative response plot.
// https://darkclearskies.co.uk/products/zwo-asi-585mc-pro-usb3-0-camera
// Nominal passbands only. No measured transmission or radiometric calibration.
// https://optolong.com/cms/document/detail/id/16.html
// https://optolong.com/cms/document/detail/id/484.html
// Columns = effective RGB responses per transmitted component. Replace with
// measured values for your setup including CFA flat correction and RGB gains.
var Ha=[0.98,0.18,0.04], Hb=[0.015,0.60,0.55],
    Oa=[0.02,0.78,0.40], Ob=[0.02,0.79,0.39], S=[0.90,0.24,0.07];
// Oa approximates a 1:3 blend of 495.9 and 500.7, Ob dominated by 500.7.
// S approximates the unresolved doublet at 672.4 nm.
function dot(a,b){
   var s=0;
   for(var i=0;i<a.length;i++) s+=a[i]*b[i];
   return s;
}
// Left pseudoinverse of matrix supplied by columns, via thin QR.
function solve(cols){
   var q=[],r=[],p=[],i,j,k;
   for(j=0;j<cols.length;j++){
      var v=cols[j].slice();
      r[j]=[];
      for(i=0;i<j;i++){
         r[i][j]=dot(q[i],v);
         for(k=0;k<v.length;k++) v[k]-=r[i][j]*q[i][k];
      }
      r[j][j]=Math.sqrt(dot(v,v));
      if(!(r[j][j]>1e-7)) throw Error("Profilo degenere");
      for(k=0;k<v.length;k++) v[k]/=r[j][j];
      q[j]=v;
   }
   for(i=q.length-1;i>=0;i--){
      p[i]=q[i].slice();
      for(k=0;k<p[i].length;k++){
         for(j=i+1;j<q.length;j++) p[i][k]-=r[i][j]*p[j][k];
         p[i][k]/=r[i][i];
      }
      if(dot(p[i],p[i])>400) throw Error("Amplificazione del rumore eccessiva");
   }
   return p;
}
function emit(view,name,row,fp64){
   var id=name, n=2, terms=[];
   while(!ImageWindow.windowById(id).isNull) id=name+"_"+n++;
   for(var i=0;i<3;i++) terms.push("("+row[i].toPrecision(12)+")*$T["+i+"]");
   var pm=new PixelMath;
   pm.expression=terms.join(" + ");
   pm.useSingleExpression=true;
   pm.generateOutput=true;
   pm.rescale=false;
   pm.truncate=false;
   pm.createNewImage=true;
   pm.showNewImage=true;
   pm.newImageId=id;
   pm.newImageWidth=view.image.width;
   pm.newImageHeight=view.image.height;
   pm.newImageColorSpace=PixelMath.prototype.Gray;
   pm.use64BitWorkingImage=fp64;
   pm.newImageSampleFormat=fp64?PixelMath.prototype.f64:PixelMath.prototype.f32;
   console.writeln(id+" <- "+view.id+" : "+pm.expression);
   if(!pm.executeOn(view)) throw Error("PixelMath interrotto per "+id);
}
var channels=["Ha","Hb_check","OIII_eNhance","OIII_Synergy","SII"];

function selection(hasA,hasB,mode,custom){
   var available=[hasA,hasA,hasA,hasB,hasB];
   var defaults=[true,false,!hasB,true,true];
   return available.map(function(v,i){
      return !!v && (mode==2 ? !!custom[i] : mode==1 || defaults[i]);
   });
}

function problem(A,B,prefix,flags){
   if(!A&&!B) return "Seleziona almeno un master.";
   if(A&&B&&(A.id==B.id||A.image.width!=B.image.width||A.image.height!=B.image.height))
      return "Servono due master distinti di pari dimensioni.";
   if(!/^[A-Za-z_][A-Za-z0-9_]{0,31}$/.test(prefix))
      return "Prefisso non valido. Usa lettere, numeri e _ senza iniziare con un numero (max 32).";
   if(flags.indexOf(true)<0) return "Seleziona almeno una mappa disponibile.";
   return "";
}

function main(){
   var views=[],wins=ImageWindow.windows,i;
   for(i=0;i<wins.length;i++){
      var v=wins[i].mainView;
      if(v.image.isColor) views.push(v);
   }
   views.sort(function(x,y){return x.id<y.id?-1:x.id>y.id?1:0;});
   var d=new Dialog;
   d.windowTitle="LineSplit 0.2.0";
   function layout(vertical,space,margin){
      var s=new Sizer(vertical);s.spacing=space;s.margin=margin||0;return s;
   }
   function label(parent,text){
      var l=new Label(parent);l.text=text;return l;
   }
   function group(title){
      var g=new GroupBox(d);g.title=title;g.sizer=layout(true,7,10);
      d.sizer.add(g);return g;
   }
   function combo(parent,items){
      var c=new ComboBox(parent);
      items.forEach(function(s){c.addItem(s);});c.currentItem=0;return c;
   }
   function row(g,title,control){
      var h=layout(false,8),l=label(g,title);
      l.setMinWidth(g.font.width("Optolong L-eNhance   "));
      h.add(l);h.add(control,100);g.sizer.add(h);return h;
   }
   function tool(path,tip){
      var t=new ToolButton(d);t.icon=d.scaledResource(path);
      t.setScaledFixedSize(24,24);t.toolTip=tip;return t;
   }
   function view(c){return c.currentItem>0?views[c.currentItem-1]:null;}
   function selectId(c,id){
      c.currentItem=0;
      for(var j=0;j<views.length;j++) if(views[j].id==id)c.currentItem=j+1;
   }
   function flags(){
      return selection(!!view(a),!!view(b),mode.currentItem,checks.map(function(c){return c.checked;}));
   }
   function info(c){
      var v=view(c);
      return v ? v.image.width+" × "+v.image.height : "—";
   }
   function refresh(){
      var A=view(a),B=view(b),f=flags(),manual=mode.currentItem==2;
      dimA.text=info(a);dimB.text=info(b);
      for(var j=0;j<checks.length;j++){
         if(!manual)checks[j].checked=f[j];
         checks[j].enabled=manual && !!(j<3?A:B);
      }
      var msg=problem(A,B,prefix.text,f);
      var count=f.filter(function(x){return x;}).length;
      status.text=!views.length?"Apri un master RGB lineare e riavvia LineSplit.":
         msg|| (count==1?"1 mappa":"Mappe selezionate: "+count)+"  ·  "+info(A?a:b)+" px  ·  "+(precision.currentItem?"Float64":"Float32");
      apply.enabled=!msg;
      status.toolTip=msg||channels.filter(function(s,j){return f[j];}).map(function(s){return prefix.text+s;}).join(", ");
   }
   d.sizer=layout(true,9,10);
   var head=label(d,"<b>LineSplit</b> &nbsp; ASI585MC Pro &nbsp;·&nbsp; Profilo sperimentale");
   head.useRichText=true;d.sizer.add(head);
   var inputs=group("Master RGB lineari");
   var ids=["Nessuno"].concat(views.map(function(v){return v.id;}));
   var a=combo(inputs,ids),b=combo(inputs,ids);
   var dimA=label(inputs,""),dimB=label(inputs,"");
   [dimA,dimB].forEach(function(l){l.setMinWidth(l.font.width("99999 × 99999 "));});
   row(inputs,"Optolong L-eNhance",a).add(dimA);
   row(inputs,"Optolong L-Synergy",b).add(dimB);
   inputs.sizer.add(label(inputs,"Usa immagini registrate, con fondo sottratto, prima di SPCC e stretch."));
   var outputs=group("Mappe di emissione");
   var mode=combo(outputs,["Standard","Completa con controlli","Personalizzata"]);
   row(outputs,"Estrazione",mode);
   var checks=["Hα","Hβ (controllo)","OIII","OIII","SII"].map(function(text){
      var c=new CheckBox(outputs);c.text=text;c.onCheck=refresh;return c;
   });
   function mapRow(name,first,last){
      var h=row(outputs,name,checks[first]);
      for(var j=first+1;j<=last;j++)h.add(checks[j],100);
      if(last-first==1)h.addStretch(100);
   }
   mapRow("L-eNhance",0,2);mapRow("L-Synergy",3,4);
   var settings=group("Immagini di uscita");
   var prefix=new Edit(settings),precision=combo(settings,["32 bit reali","64 bit reali"]);
   var line=row(settings,"Prefisso ID",prefix);
   line.addSpacing(6);line.add(label(settings,"Precisione"));line.add(precision);
   prefix.toolTip="Esempio: LS_ produce LS_Ha. Gli ID esistenti sono preservati.";
   precision.toolTip="A 64 bit anche PixelMath usa un buffer di calcolo a doppia precisione.";
   settings.sizer.add(label(settings,"Scale indipendenti. Nessuna normalizzazione o troncatura."));
   var status=label(d,"");d.sizer.add(status);
   var bar=layout(false,5),pi=":/process-interface/";
   var instance=tool(pi+"new-instance.png","Nuova istanza — trascina sul workspace per salvare le impostazioni.");
   var apply=tool(pi+"apply.png","Applica — crea le mappe selezionate.");
   var help=tool(pi+"browse-documentation.png","Guida rapida");
   var reset=tool(pi+"reset.png","Ripristina i valori iniziali");
   var close=new PushButton(d);close.text="Chiudi";close.icon=d.scaledResource(":/icons/close.png");
   bar.add(instance);bar.add(apply);bar.addStretch();bar.add(close);bar.add(help);bar.add(reset);
   d.sizer.add(bar);
   function defaults(){
      a.currentItem=b.currentItem=mode.currentItem=precision.currentItem=0;
      prefix.text="LS_";refresh();
   }
   function saveInstance(){
      Parameters.set("masterA",view(a)?view(a).id:"");
      Parameters.set("masterB",view(b)?view(b).id:"");
      Parameters.set("mode",mode.currentItem);
      Parameters.set("precision",precision.currentItem);
      Parameters.set("prefix",prefix.text);
      checks.forEach(function(c,j){Parameters.set("map"+j,c.checked);});
   }
   function restore(){
      if(Parameters.has("masterA"))selectId(a,Parameters.getString("masterA"));
      if(Parameters.has("masterB"))selectId(b,Parameters.getString("masterB"));
      if(Parameters.has("mode"))mode.currentItem=Parameters.getInteger("mode");
      if(Parameters.has("precision"))precision.currentItem=Parameters.getInteger("precision");
      if(Parameters.has("prefix"))prefix.text=Parameters.getString("prefix");
      checks.forEach(function(c,j){if(Parameters.has("map"+j))c.checked=Parameters.getBoolean("map"+j);});
      refresh();
   }
   instance.onMousePress=function(){
      saveInstance();instance.hasFocus=true;instance.pushed=false;d.newInstance();
   };
   apply.onClick=function(){d.ok();};
   close.onClick=function(){d.cancel();};
   reset.onClick=defaults;
   help.onClick=function(){
      (new MessageBox("Seleziona uno o due master RGB lineari con identico ritaglio.\n\n"+
        "Standard usa OIII di L-Synergy quando disponibile. Completa aggiunge Hβ e OIII di L-eNhance. Personalizzata permette di scegliere ogni mappa.\n\n"+
        "Il triangolo salva le impostazioni sul workspace. Il quadrato avvia PixelMath. Gli originali restano intatti.\n\n"+
        "Le intensità sono relative. Per conservare i valori fuori da [0,1] alla riapertura di XISF usa il suggerimento di lettura no-normalize.","LineSplit — Guida")).execute();
   };
   a.onItemSelected=b.onItemSelected=mode.onItemSelected=precision.onItemSelected=refresh;
   prefix.onTextUpdated=refresh;
   defaults();restore();
   d.setMinWidth(d.font.width("M")*55);
   d.adjustToContents();
   if(!d.execute()) return;
   var A=view(a),B=view(b),f=flags(),error=problem(A,B,prefix.text,f);
   if(error)throw Error(error);
   var rows=solve([Ha,Hb,Oa]).concat(solve([S,Ob]).reverse());
   for(i=0;i<f.length;i++) if(f[i])
      emit(i<3?A:B,prefix.text+channels[i],rows[i],precision.currentItem==1);
}
try {main();} catch(e){(new MessageBox(String(e),"LineSplit")).execute();}
