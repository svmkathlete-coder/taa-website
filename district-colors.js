// Colour of each district, as used on the Home map; the calendar dots use the same colours.
(function(){
  var C={"adilabad": "#4FC3B5","hyderabad": "#F2F2F2","jagtial": "#E6C14A","jangaon": "#C98BE0","mulugu": "#C98BE0","jogulamba gadwal": "#9F8CF0","kamareddy": "#EF8FBE","karimnagar": "#E6C14A","khammam": "#E08A6B","komaram bheem asifabad": "#4FC3B5","mahabubabad": "#C98BE0","mahabubnagar": "#9F8CF0","mancherial": "#4FC3B5","medak": "#6FA8F5","medchal-malkajgiri": "#4CCBE6","nagarkurnool": "#9F8CF0","nalgonda": "#7FCB6E","nirmal": "#4FC3B5","nizamabad": "#EF8FBE","peddapalli": "#E6C14A","rajanna sircilla": "#E6C14A","ranga reddy": "#4CCBE6","sangareddy": "#6FA8F5","siddipet": "#6FA8F5","suryapet": "#7FCB6E","vikarabad": "#4CCBE6","wanaparthy": "#9F8CF0","warangal": "#C98BE0","hanumakonda": "#C98BE0","yadadri bhuvanagiri": "#7FCB6E","bhadradri kothagudem": "#E08A6B","jayashankar bhupalpally": "#C98BE0","narayanpet": "#9F8CF0"};
  var names=Object.keys(C);
  window.TAA_DCOL={
    of:function(venue){var v=String(venue||'').toLowerCase();
      if(/komurambheem|komaram/.test(v))return C['komaram bheem asifabad'];
      if(/badradri|bhadradri/.test(v))return C['bhadradri kothagudem'];
      for(var i=0;i<names.length;i++){if(v.indexOf(names[i])>=0)return C[names[i]];}
      return '#FFB85C';}
  };
})();
