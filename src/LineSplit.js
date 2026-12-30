// LineSplit 0.1.1 | PixInsight PJSR | experimental, relative intensities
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
function emit(view,name,row){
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
   pm.newImageSampleFormat=PixelMath.prototype.f32;
   console.writeln(id+" <- "+view.id+" : "+pm.expression);
   if(!pm.executeOn(view)) throw Error("PixelMath interrotto per "+id);
}
function main(){
   var wins=ImageWindow.windows, views=[],i;
   for(i=0;i<wins.length;i++) if(wins[i].mainView.image.isColor) views.push(wins[i].mainView);
   if(!views.length) throw Error("Apri almeno un master RGB lineare.");
   var d=new Dialog;
   d.windowTitle="LineSplit 0.1.1 | ASI585MC Pro (profilo indicativo)";
   d.sizer=new Sizer(true);
   d.sizer.margin=12; d.sizer.spacing=7;
   function label(t){var l=new Label(d); l.text=t; d.sizer.add(l);}
   function pick(title){
      label(title);
      var c=new ComboBox(d);
      c.addItem("Nessuno");
      for(var j=0;j<views.length;j++) c.addItem(views[j].id);
      c.currentItem=0; d.sizer.add(c); return c;
   }
   label("Usa master RGB lineari, fondo sottratto, senza SPCC o stretch.");
   label("Con due master verifica prima allineamento e ritaglio comune.");
   var a=pick("Optolong L-eNhance (Ha + Hb + OIII)");
   var b=pick("Optolong L-Synergy (SII + OIII)");
   var extra=new CheckBox(d);
   extra.text="Mostra anche Hb e OIII di controllo da L-eNhance";
   d.sizer.add(extra);
   label("Scale relative indipendenti. Nessuna combinazione o troncatura.");
   var h=new Sizer(false); h.spacing=8; h.addStretch();
   var ok=new PushButton(d), cancel=new PushButton(d);
   ok.text="Estrai"; ok.onClick=function(){d.ok();};
   cancel.text="Annulla"; cancel.onClick=function(){d.cancel();};
   h.add(ok); h.add(cancel); d.sizer.add(h); d.adjustToContents();
   if(!d.execute()) return;
   var A=views[a.currentItem-1], B=views[b.currentItem-1];
   if(!A&&!B) throw Error("Seleziona almeno un master.");
   if(A&&B&&(A.id==B.id||A.image.width!=B.image.width||A.image.height!=B.image.height))
      throw Error("Servono due master distinti di pari dimensioni.");
   var pa=solve([Ha,Hb,Oa]), pb=solve([S,Ob]);
   if(A){
      emit(A,"LS_Ha",pa[0]);
      if(extra.checked) emit(A,"LS_Hb_check",pa[1]);
      if(!B||extra.checked) emit(A,"LS_OIII_eNhance",pa[2]);
   }
   if(B){
      emit(B,"LS_OIII_Synergy",pb[1]);
      emit(B,"LS_SII",pb[0]);
   }
}
try {main();} catch(e){(new MessageBox(String(e),"LineSplit")).execute();}

