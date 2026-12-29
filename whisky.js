/* 高單價酒類獎勵辦法（Wei 提供的表，2026/12、2027/1）；red＝原表紅字 */
(function(){/*r465：依資料月份自動換*/var G=[
{brand:"Beam",rule:"每銷售 1 瓶，每瓶獎金 500 元",items:[["2831503500470/1","Bowmore 22Y 0.7L"],["2831504700120/1","Laphroaig 25Y Bessie 0.7L"]]},
{brand:"Beam",rule:"每銷售 1 瓶，每瓶獎金 2,500 元",items:[["2831503500400/1","Bowmore 30Y 0.7L"],["2831503500370/1","Bowmore 33Y Timeless 0.7L"]]},
{brand:"Macallan",rule:"每銷售 1 瓶，送 Mac Colour 15Y 0.7L 1 瓶（訂價 4,950）",items:[["2831568701550/1","Mac DC 30Y 0.7L"],["2831568701900/1","Mac Colour 30Y 0.7L"],["2831568701230/1","Mac Sherry 30Y 0.7L"]]},
{brand:"Macallan",rule:"每銷售 1 瓶，送 Mac Colour 18Y 0.7L 1 瓶（訂價 11,000）",items:[["2831568701670/1","Mac M Decan. Copper 0.7L"]]},
{brand:"Royal Salute",rule:"每銷售 1 瓶，送 RS 62 Gun Salute 0.7L 1 瓶（訂價 72,000）",note:"可議價至 85 折，另有需求可與採購討論",items:[["2822524700350/1","RS King Charles 3 0.7L"],["2822524700361","RS 51Y Time Series 0.7L"]]},
{brand:"Aberlour",rule:"每銷售 1 瓶，獎金 10,000 元",items:[["2831553300161","Aberlour 50Y 0.7L"]]},
{brand:"Rosebank",rule:"每銷售 1 瓶，每瓶獎金 5,000 元",items:[["2831694900030/1","Rosebank Remarkable 31YO"]]},
{brand:"Rosebank",rule:"每銷售 1 瓶，每瓶獎金 8,000 元",items:[["2831694900020/1","Rosebank 1990 32YO 0.7L"],["2831694900040/1","Rosebank SingleCask 33YO"]]},
{brand:"Highland Park",rule:"每銷售 1 瓶，每瓶獎金 500 元",items:[["2831584700720/1","HP 19YO #4826 0.7L"]]},
{brand:"Johnnie Walker",rule:"每銷售 1 瓶，每瓶獎金 20,000 元",items:[["2822516700670/1","JW Ruby 40YO 0.7L"]]},
{brand:"DEWAR'S",rule:"單月銷售累計滿 $10,000，獎勵金 350 元",items:[["2822580000100/1","Dewar's Double 20Y 0.5L"],["2822580000120/1","Dewar's Double 26Y 0.5L"],["2822580000130/1","Dewar's Double 30Y 0.5L"]]},
{brand:"Glen Deveron",rule:"每銷售 1 瓶，每瓶獎金 2,000 元",items:[["2831552300020/1","Glen Deveron 40Y 0.7L"]]},
{brand:"Hennessy / Glenmorangie",red:1,rule:"單月銷售累計滿 $10,000，獎勵金 200 元",items:[["2821514900210/1","HSY Paradis 0.7L"],["2821514700090/1","HSY Paradis L 0.7L"],["2821514800470/1","HSY Richard 2021 0.7L"],["2831559701100/1","GN Signet Reserve 0.7L"],["2831559700900/1","GN The Aureum 21Y 0.7L"],["2831559701200/1","GN 25Y 0.7L"]]},
{brand:"Glenmorangie",red:1,rule:"單月銷售累計滿 $10,000，獎勵金 100 元",items:[["2831559700020/1","GN Signet 0.7L"]]}
];
var AB={brand:"Aberfeldy",rule:"單月銷售累計滿 $10,000，獎勵金 200 元",items:[["2831537000210/1","Aberfeldy 12Y 0.7L"],["2831537000240/1","Aberfeldy 16Y 0.7L"],["2831537000040/1","Aberfeldy 21Y 0.7L"],["2831537000220/1","Aberfeldy 25Y 0.7L"],["2831537000230/1","Aberfeldy 28Y 0.7L"]]};
var GF={brand:"Glenfiddich",rule:"每銷售 1 瓶，獎金 1,600 元",note:"1 月新增",items:[["2831565700530/1","GF 30Y Time Series 0.7L"]]};
var OK=["2026-12","2027-01"];
function mon(){try{var m=data.report.through.slice(0,7);return OK.indexOf(m)<0?OK[OK.length-1]:m}catch(e){return OK[0]}}
window.WHISKY={get month(){return mon()},get groups(){return (mon()==="2027-01"?[GF]:[]).concat(G,[AB])}};
})();
