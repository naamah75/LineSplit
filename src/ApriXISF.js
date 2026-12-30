// LineSplit 0.1.1 - preserve signed floating-point samples.
(function(){
   var dialog = new OpenFileDialog;
   dialog.caption = "Apri mappe XISF senza normalizzazione";
   dialog.filters = [["XISF", "*.xisf"]];
   dialog.multipleSelections = true;
   if (!dialog.execute()) return;
   for (var i=0; i<dialog.fileNames.length; ++i) {
      var windows = ImageWindow.open(dialog.fileNames[i], "", "no-normalize");
      for (var j=0; j<windows.length; ++j) windows[j].show();
   }
})();
