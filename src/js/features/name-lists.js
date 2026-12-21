// Name lists for the name generator. Each group is one culture, and a name always takes its
// first name and surname from the same group.
'use strict';

const nameList = text => text.trim().split(/\s+/);

// Surnames are stored in their masculine form. These give the form used for women.
const russianFeminine = s => (/(ov|ev|in|yn)$/.test(s) ? s + 'a' : s);
const polishFeminine = s => s.replace(/ki$/, 'ka');
const czechFeminine = s =>
  /y$/.test(s)
    ? s.slice(0, -1) + 'a'
    : /a$/.test(s)
      ? s.slice(0, -1) + 'ova'
      : /ek$/.test(s)
        ? s.slice(0, -2) + 'kova'
        : /ec$/.test(s)
          ? s.slice(0, -2) + 'cova'
          : s + 'ova';
const greekFeminine = s =>
  s.replace(/idis$/, 'idou').replace(/os$/, 'ou').replace(/is$/, 'i').replace(/as$/, 'a');

const NAME_STYLES = {
  anglo: {
    label: 'English',
    groups: {
      english: {
        label: 'English',
        feminine: nameList(`
          Alice Beatrice Clara Edith Eleanor Florence Grace Harriet Ivy Josephine Margaret Matilda Rose Ruth
          Violet Winifred Ada Adelaide Agatha Agnes Amelia Anne Annabel Arabella Audrey Augusta Barbara
          Bridget Caroline Catherine Cecily Charlotte Constance Cordelia Daisy Dorothy Edna Effie Eliza
          Elizabeth Ella Ellen Elsie Emily Emma Esther Ethel Evelyn Faith Fanny Felicity Frances Georgiana
          Georgina Gertrude Gwendolyn Hannah Hazel Helen Henrietta Hester Hilda Honor Imogen Irene Isabel
          Isadora Jane Janet Jemima Joan Judith Julia Juliet Katherine Kitty Laura Lavinia Leah Lettice
          Lilian Lily Lottie Louisa Lucy Lydia Mabel Madeline Maisie Marian Marjorie Martha Mary Maud May
          Mildred Millicent Miriam Molly Muriel Nancy Nell Olive Olivia Ophelia Pansy Patience Pearl
          Penelope Philippa Phoebe Polly Prudence Rebecca Rosalind Rosamund Sabina Sarah Sophia Susannah
          Sybil Tabitha Theodora Thomasina Ursula Vera Victoria Annie Bertha Blanche Celia Clementine Dinah
          Dora Elinor Eloise Emmeline Estelle Eugenie Flora Freda Gladys Hattie Ida Isobel Jessamine Joyce
          Katharine Leonora Letitia Lorna Mae Margery Marigold Minnie Octavia Peggy Phyllis Primrose Rhoda
          Rosie Sadie Selina Sylvia Temperance Verity Viola Wilma Winnie Alma Amabel Annis Beryl Camilla
          Cora Delia Dulcie Esme Fern Gwen Jocelyn Kathleen Lettie Lucinda Marcia Meredith Opal Rowena Sally
          Thea Tess Willa Hope Joy Lorraine Bess Betsy Charity Clarice Doris Hermione Iris Linnet Mercy
          Myrtle Netta Odette Pamela Adeline Alberta Bella Bernadette Diana Dorcas Ernestine Frederica
          Hettie Honora Jean Keziah Leonie Lucilla Mariana Nettie Sophronia Theresa Wilhelmina
        `),
        masculine: nameList(`
          Albert Arthur Edmund Frederick George Harold Henry Hugh Jasper Leonard Oliver Rupert Thomas Walter
          William Edwin Abel Adrian Alan Alfred Algernon Ambrose Amos Andrew Anthony Archibald Arnold
          Augustus Austin Barnaby Bartholomew Basil Benedict Benjamin Bertram Cecil Cedric Charles
          Christopher Clarence Clement Clifford Colin Conrad Cuthbert Cyril Daniel David Dennis Desmond
          Dominic Donald Douglas Edgar Edward Elias Elijah Ellis Emmett Ernest Eustace Felix Ferdinand
          Francis Gabriel Geoffrey Gerald Gilbert Giles Godfrey Gordon Graham Gregory Guy Harvey Herbert
          Horace Howard Humphrey Jack Jacob James Jeremiah Jeremy John Jonah Jonathan Joseph Joshua Julian
          Kenneth Lawrence Lionel Lucas Malcolm Martin Matthew Maurice Max Miles Montague Nathaniel Neville
          Nicholas Noel Norman Oscar Oswald Patrick Percival Percy Peter Philip Quentin Ralph Raymond
          Reginald Richard Robert Roderick Roger Roland Ronald Rowan Rufus Samuel Sebastian Septimus Silas
          Simon Solomon Stanley Stephen Theodore Timothy Tobias Toby Tristan Victor Vincent Wallace Warren
          Wilfred Winston Abraham Aubrey Baldwin Barnabas Bernard Caspar Cornelius Crispin Dudley Ebenezer
          Elliot Everett Ezra Gideon Harry Hector Ignatius Isaiah Jeffrey Jerome Josiah Kit Lambert Laurence
          Leopold Lewis Linus Lucian Marcus Mark Matthias Merrick Morris Mortimer Ned Nigel Orlando Osborne
          Phineas Reuben Rex Rowland Russell Seymour Sidney Spencer Sylvester Terence Thaddeus Tristram
          Valentine Vernon Wendell Wesley Wilbur Willoughby Alexander Anselm Bram Calvin Clive Dorian Emery
          Frank Leland Lyle Neil Stuart Ted Wyatt
        `),
        surnames: nameList(`
          Ashford Blackwood Carrow Dunmore Ellery Fairfax Hale Hollis Lockwood Marsh Pemberton Radcliffe
          Thorne Wren Whitlock Yardley Abbott Ainsworth Aldridge Allerton Appleby Archer Arkwright Ashby
          Ashworth Atherton Atwood Avery Bailey Baker Banks Barlow Barnes Barrington Bartlett Baxter
          Beaumont Beckett Bennett Bentley Beresford Bingham Birch Bishop Blackburn Blake Blythe Bolton
          Bradford Bramwell Brewster Bridges Brook Brooks Browning Buckley Burton Bywater Caldwell Carlisle
          Carter Cartwright Chambers Chandler Chapman Chatterton Chester Clayton Clifford Colby Cole
          Collingwood Cooper Corbett Cotton Crane Crawley Cromwell Crosby Dalton Darby Davenport Dawson Day
          Denholm Dexter Drake Draper Dudley Easton Eastwood Eaton Elliott Ellison Emerson Everett Farley
          Farrow Fawcett Fenwick Fielding Finch Fisher Fleming Fletcher Ford Forster Fowler Foxley Frost
          Fuller Garland Garrett Gibbs Gilbert Goodwin Gould Grafton Granger Graves Greenwood Gresham Grey
          Hadley Hall Hamilton Harcourt Hardwick Hargreaves Harper Hartley Harwood Hastings Hatherley
          Hawthorne Hayward Heathcote Hewitt Hill Holloway Holt Hunt Hurst Ingram Jarvis Jennings Kemp
          Kendall Kent Kingsley Kirby Knight Lacey Lambert Lane Langley Latimer Lawson Leigh Linton Lister
          Lowell Lyle Maddox Mallory Manning Marlow Marsden Mason Mayhew Meadows Mercer Merriman Middleton
          Milton Moore Morley Mortimer Moss Nash Newell Norris Norton Oakley Ogden Osborne Overton Paget
          Palmer Parker Parrish Paxton Payne Pearce Penrose Perry Pickering Pike Porter Prescott Preston
          Quill Ramsey Randall Ransome Rayner Ridley Rivers Rowe Rowley Russell Rutherford Ryder Sackville
          Salter Sanderson Sawyer Saxon Selby Sexton Shaw Shelby Sherwood Shipley Slater Somerset Spencer
          Stafford Stanhope Stanley Sterling Stokes Stone Stratton Sutton Swift Talbot Tanner Taylor Temple
          Thackeray Thatcher Thornton Thorpe Tilney Tolliver Townsend Tremayne Tucker Turner Underwood Upton
          Vance Wade Wainwright Walker Warburton Ward Warren Waterhouse Webb Webster Wells Wentworth
          Westbrook Whitaker Whitfield Wickham Wilde Willoughby Winslow Winterbourne Woodhouse Woodward
          Worthington Wyatt Yates York Ackroyd Ashcroft Barker Blunt Bramley Brierley Burgess Cawley
          Chalmers Coles Dashwood Elwood Fairweather Ferrars Goodall Hartwell Hebden Holbrook Kettering
          Kimble Lowry Marchbank Netherby Oldfield Pennington Rook Sharpe Smallwood Snow Thistlewood
          Whitmore
        `)
      }
    }
  },
  celtic: {
    label: 'Celtic',
    groups: {
      irish: {
        label: 'Irish',
        feminine: nameList(`
          Aoife Brigid Caoimhe Deirdre Fionnuala Maeve Niamh Orla Saoirse Siobhan Una Ailbhe Aileen Aine
          Aisling Alana Blathnaid Brona Bronagh Caitriona Ciara Clodagh Cliodhna Dearbhla Derval Dervla
          Doireann Eabha Eileen Eimear Eithne Emer Erin Grainne Iseult Mairead Mairin Muirne Nuala Oonagh
          Orfhlaith Riona Roisin Sadhbh Sile Sinead Sorcha Treasa Ailis Bebhinn Caoilfhionn Ciannait Cristin
          Fainche Finola Ide Liadan Muireann Sionainn Talulla Ethna Grania Ita Neasa Aideen Ashling Brenda
          Ciannat Eavan Fidelma Gobnait Ronnat
        `),
        masculine: nameList(`
          Aodhan Bran Cathal Cormac Declan Eamon Lorcan Niall Oisin Ronan Tadhg Aengus Ardal Art Barra
          Bearach Brendan Cairbre Caoimhin Ceallach Cian Ciaran Colm Conal Conan Conn Conor Cuan Daithi
          Diarmuid Donal Donncha Eanna Eoghan Eoin Fearghal Feidhlim Fiachra Finbar Fintan Fionn Garbhan
          Lugh Malachy Mannix Muiris Naoise Odhran Padraig Peadar Ruairi Seamus Sean Seanan Tiernan Aidan
          Cillian Daire Flann Laoghaire Lochlann Manus Riordan Ruadhan Senan Turlough Ultan Colman Dara
          Felim Kevin
        `),
        surnames: nameList(`
          Byrne Callaghan Doyle Fitzgerald Gallagher Kerrigan Mulroney Nolan Quinlan Sheridan Tierney Ahern
          Barry Boyle Brady Breen Brennan Burke Cahill Carey Carroll Casey Cassidy Clancy Coffey Collins
          Connolly Conroy Corcoran Costello Cullen Cummins Daly Delaney Dempsey Devlin Dolan Donnelly
          Donovan Dooley Dowling Duffy Duggan Dunne Egan Farrell Finnegan Flaherty Flanagan Flynn Foley
          Gleeson Grady Hanlon Hannigan Healy Hegarty Hennessy Hogan Horgan Kavanagh Keane Kearney Keegan
          Kelleher Kennedy Kenny Keogh Kilbride Kinsella Lafferty Lalor Lynch Madden Maguire Mahon Malone
          Maloney McCarthy McGrath McKenna McNamara Meagher Moloney Monaghan Mooney Moran Moriarty Mulcahy
          Mulligan Murphy Nagle Noonan O'Brien O'Connell O'Connor O'Donnell O'Dwyer O'Hara O'Keeffe O'Leary
          O'Malley O'Neill O'Reilly O'Shea O'Sullivan Phelan Quigley Quinn Rafferty Regan Rooney Ryan
          Scanlon Sheehan Sweeney Tobin Twomey Whelan
        `)
      },
      scottish: {
        label: 'Scottish',
        feminine: nameList(`
          Eilidh Isla Ailsa Annag Beathag Beitris Catriona Ciorstaidh Curstag Ealasaid Elspeth Euphemia
          Fenella Fiona Floraidh Iona Ishbel Jessie Kirsteen Kirsty Lilias Maighread Mairi Marsali Moira
          Morag Morven Peigi Raonaid Rhona Rona Seonag Seonaid Sheena Shona Sine Teasag Effie Isobel Jean
          Lorna Mhairi Morna Senga Una Agnes Alison Christina Davina Elsbeth Grizel Jinty Kenna Lachina
          Magdalen Muirgheal Nessa Oighrig Robina Sorcha Struana Thomasina Wilma Annabella Catrina Eithne
          Leana Marion
        `),
        masculine: nameList(`
          Calum Ewan Fergus Ailean Alasdair Angus Artair Coinneach Coll Domhnall Dougal Duncan Dughall
          Eachann Fionnlagh Gilleasbuig Gillies Gregor Hamish Iain Lachlan Murdo Ruaraidh Seumas Somerled
          Somhairle Sorley Torcuil Tormod Uisdean Alastair Archibald Blane Callum Cameron Craig Donald Euan
          Finlay Fraser Gavin Gordon Graeme Grant Hector Innes Kenneth Lennox Lorne Magnus Malcolm Neil
          Niven Ross Ruaridh Struan Tavish Torquil Ninian Kester Rab Wallace Crawford Logan Mungo Murray
          Rory
        `),
        surnames: nameList(`
          MacLeod MacAllister MacArthur MacAulay MacBain MacBeth MacCallum MacDonald MacDougall MacDuff
          MacEwan MacFarlane MacGregor MacInnes MacIntyre MacKay MacKenzie MacKinnon MacLachlan MacLaren
          MacLean MacMillan MacNab MacNeil MacPherson MacQueen MacRae MacTavish Buchanan Cameron Campbell
          Drummond Douglas Ferguson Forbes Fraser Gordon Graham Grant Innes Keith Kerr Lennox Leslie Lindsay
          Menzies Munro Murray Ogilvy Robertson Ross Sinclair Stewart Sutherland Urquhart Wallace Abernethy
          Baird Blair Boyd Cochrane Crawford Cunningham Dalgleish Dunbar Erskine Fergusson Gilchrist Guthrie
          Haig Hamilton Hay Kincaid Kirkpatrick Lamont Livingstone Lockhart Maxwell Moffat Montgomery
          Morrison Napier Pollock Ramsay Rankin Scott Shaw Strachan Tennant Wishart Wylie Galbraith
          Johnstone Kennedy Logan MacAskill
        `)
      },
      welsh: {
        label: 'Welsh',
        feminine: nameList(`
          Rhiannon Annwen Bethan Bronwen Cari Carys Ceinwen Delyth Eira Eirlys Elin Enid Eilwen Eryl Ffion
          Gwen Gwenllian Gwyneth Heledd Lleucu Lowri Myfanwy Nesta Nia Rhian Seren Tegan Tegwen Teleri
          Blodwen Cerys Dilys Dwynwen Eurwen Eluned Esyllt Glenys Gwenda Luned Meinir Mererid Nerys Olwen
          Sian Siwan Tangwen Angharad Arianwen Branwen Catrin Elen Ffraid Gwenhwyfar Mair Megan Morfudd Non
          Rhonwen Gwawr Mali Gwladys Elinor Anwen Glesni Haf Llinos Manon Menna Mabli Nest Siani
        `),
        masculine: nameList(`
          Alun Aneurin Bedwyr Berwyn Bleddyn Bryn Cadell Cadfael Cadoc Cadwgan Cai Caradoc Carwyn Cynan
          Dafydd Dai Deiniol Dewi Dyfan Dylan Elis Elwyn Emlyn Emrys Evan Gareth Geraint Gethin Glyn Goronwy
          Gruffydd Gwilym Gwion Gwyn Huw Hywel Idris Ieuan Iestyn Ifor Iolo Iorwerth Islwyn Lleu Llewellyn
          Llyr Macsen Madoc Meical Meirion Meredydd Morgan Myrddin Osian Owain Peredur Pryderi Rhodri
          Rhydian Rhys Sion Taliesin Trefor Tudur Wyn Aled Arwel Cledwyn Dyfrig Emyr Garmon Ianto Tomos
        `),
        surnames: nameList(`
          Bevan Bowen Davies Evans Griffiths Howell Hughes Jenkins Lloyd Llewellyn Morgan Parry Powell Price
          Pritchard Prosser Pugh Rees Vaughan Watkins Williams Jones Owen Gwynne Meredith Pryce Thomas
          Roberts Edwards Lewis Phillips Morris James Harris Rowlands Jarvis Gruffudd Probert Bowden
          Cadwaladr Gethin Gough Hopkin Humphreys Ifans Jeffreys Kemble Madoc Maddock Mostyn Nanney Parri
          Penry Perkins Powys Prydderch Puw Rhydderch Tudor Wynne Beddoe Bellis Bevin Blethyn Cadogan
          Craddock Dafis Eynon Floyd Gittins Gwilliam Hoskins Ithel Jervis Lougher Meyrick Mathias Moyle
          Parfitt Prichard Rhys Trahearn Yorath Gethen Bennion Merrick Pumphrey
        `)
      }
    }
  },
  germanic: {
    label: 'Germanic',
    groups: {
      german: {
        label: 'German',
        feminine: nameList(`
          Adelheid Agathe Alwine Amalie Anja Anke Anneliese Babette Bettina Brigitte Brunhilde Christa Dora
          Edeltraud Elfriede Elke Elsa Else Emma Erika Erna Frieda Friederike Gabriele Gerda Gertrud Gisela
          Greta Gretchen Hannelore Hedwig Heide Heidi Heike Helene Henrike Hermine Hildegard Hilke Ida Ilse
          Imke Inge Irmgard Johanna Josefa Jutta Katharina Klara Leni Liesel Lieselotte Lotte Luise Magda
          Magdalena Margarete Marlene Martha Mathilde Meike Mina Minna Monika Nele Ottilie Paula Petra
          Renate Rosamunde Rosemarie Sabine Sieglinde Silke Sophie Susanne Svenja Theda Theresia Trude Ulla
          Ulrike Ursula Ute Waltraud Walburga Wiebke Wilhelmine Annemarie Beate Christel Elisabeth Emilie
          Frauke Gesa Hanna Henriette Hertha Jana Kerstin Lena Liane Lina Mareike Marga Nina Romy Rosalie
          Thea Wilma Adelinde Cordula Gundula Hiltrud Isolde Kunigunde Mechthild Ortrun Ricarda Rotraud Uta
          Wiltrud Adele Annegret Carola Doris Edda Elvira Gitte Hella Herta Irma Jette Karoline Lene Marthe
          Resi Rike Senta Steffi Tanja Vroni Clementine Dorothea Eleonore Franziska Gudrun Hedda
        `),
        masculine: nameList(`
          Adalbert Albrecht Alois Anselm Anton Armin Arnulf Axel Balthasar Benedikt Bernd Bernhard Berthold
          Burkhard Carsten Christoph Claus Conrad Detlef Dieter Dietrich Eberhard Eckhard Egon Ekkehard Emil
          Engelbert Erich Ernst Erwin Eugen Ewald Falk Ferdinand Florian Franz Friedrich Fritz Georg Gerhard
          Gernot Gottfried Gottlieb Gregor Gunther Gustav Hans Hartmut Hartwig Heiko Heinrich Helmut Hermann
          Horst Hubert Hugo Ingo Jakob Joachim Johann Jonas Jorg Josef Jurgen Kaspar Klaus Konrad Kurt
          Leopold Lorenz Lothar Ludwig Lukas Lutz Manfred Markus Matthias Moritz Nikolaus Norbert Oskar Otto
          Rainer Reinhard Reinhold Rolf Rudolf Siegfried Sigmund Stefan Theodor Thilo Torsten Ulrich Uwe
          Valentin Volker Walther Werner Wilhelm Wolfgang Wolfram Amadeus Arno Benno Bodo Eckart Egbert
          Emmerich Erhard Fabian Gebhard Gerd Hagen Hannes Heino Henning Holger Immanuel Kilian Leonhard
          Malte Mathis Meinhard Ortwin Ottokar Raimund Ruprecht Siegmar Tassilo Theobald Till Vinzenz
          Wendelin Winfried Friedhelm Kuno Meinrad Odo Volkmar Waldemar Wieland Wilfried Fridolin Hasso Jost
          Klemens Konstantin Quirin Vitus Xaver
        `),
        surnames: nameList(`
          Ackermann Adler Albrecht Altmann Bachmann Bader Bauer Baumann Baumgartner Beck Becker Behrens
          Berger Bergmann Beyer Biermann Bischoff Blum Bock Bohm Brandt Braun Brenner Brinkmann Busch
          Dietrich Dorn Ebert Eckert Ehrlich Engel Engelhardt Fischer Fleischer Franke Friedrich Fuchs
          Gartner Geiger Gerber Graf Gross Gruber Haas Hahn Hartmann Hauser Heinemann Heller Herrmann Hess
          Hirsch Hoffmann Hofmann Holzer Horn Huber Jager Jung Kaiser Keller Kessler Kirchner Klein Koch
          Kohler Konig Kraft Kramer Kraus Krause Kruger Kuhn Lang Lange Lehmann Lindner Lorenz Ludwig Maier
          Mann Maurer Mayer Meier Meyer Moller Muller Neumann Oswald Pfeiffer Pohl Reinhardt Richter Ritter
          Roth Sachs Sauer Schafer Scharf Schmidt Schmitt Schneider Scholz Schreiber Schroder Schubert
          Schulz Schulze Schuster Schwarz Seidel Sommer Stark Stein Steiner Strauss Thiel Vogel Vogt Wagner
          Weber Weiss Winkler Winter Wolff Zimmermann Zeller Auerbach Baldauf Blumenthal Bremer Eichhorn
          Falkenberg Feldmann Frey Fromm Gebhardt Grimm Hammer Hecht Hildebrandt Holtz Kappel Kessel
          Lindemann Marquardt Mertens Mohr Nagel Pfister Rademacher Reuter Riedel Rosenthal Schenk Schlegel
          Schwab Sperber Stahl Steinbach Sternberg Tauber Vollmer Wachter Waldmann Weidner Wendt Wiegand
          Winterfeld Ziegler Zoller Altenburg Ammann Brunner Egger Frick Fuhrmann Gasser Hafner Haller
          Kaufmann Kohl Lutz Messner Moser Nussbaum Obermeier Pichler Reiter Rieder Stauffer Trautmann Unger
          Wanner Wenger Wieser Wyss Zollinger Bottcher Dressler Eisler Faber Gerlach Gessner Grunewald
          Hartung Hennig Imhof Kempf Klinger Kretschmer Martens Nadler Opitz Pfaff Rausch Rohde Sattler
          Schott Seeger Siebert Stolz Thoma Ullmann Voss Wendel Wittig Zander
        `)
      },
      dutch: {
        label: 'Dutch',
        feminine: nameList(`
          Femke Fenna Geertje Hendrikje Janneke Jet Lieke Liesbeth Maaike Marieke Marijke Mieke Neeltje
          Saskia Sientje Tineke Trijntje Wilhelmina Willemijn Ymke Aleida Anouk Bente Carlijn Elske Evi
          Fleur Ineke Jolien Lisanne Machteld Marit Noor Roos Sanne Sterre Veerle Anneke Antje Annelies Cato
          Daphne Dieuwke Eline Esmee Floor Froukje Gerda Hanneke Ilse Inge Jikke Joke Josien Karlijn
          Klaartje Lotte Lotje Maartje Mirjam Nienke Renske Rianne Sietske Tessa Tjitske Wendela Wietske
          Yfke Zoe Margriet Mathilde Aafke Berber Elisabeth Femmetje Geesje Grietje Hester
        `),
        masculine: nameList(`
          Adriaan Arjen Bart Bastiaan Cornelis Daan Dirk Floris Gerrit Gijs Hendrik Hidde Joost Joris Koen
          Lieven Maarten Niels Pieter Reinier Rutger Sander Sjoerd Stijn Teun Thijs Willem Wouter Abel Aart
          Anton Arend Barend Bram Casper Coen Diederik Douwe Evert Frans Gerard Huub Jelle Jeroen Jochem Job
          Joep Jurre Kees Klaas Lucas Marijn Matthijs Menno Mink Olof Pepijn Ruben Siebe Stefan Tijmen Tjerk
          Ties Valentijn Victor Vincent Wessel Wiebe Wim Wybren Yorick Ewout Hessel Jan Laurens Lodewijk
          Michiel Okke Roelof Sietse
        `),
        surnames: nameList(`
          Bakker Brouwer Dekker Hendriks Hoekstra Jansen Janssen Kok Kuiper Meijer Mulder Peeters Postma
          Prins Smit Schouten Timmermans Vermeulen Visser Willems Wouters Bosch Dijkstra Heemskerk Molenaar
          Roos Verhoeven Vos Wolters Achterberg Broekhuis Groen Huisman Koster Maas Nijhuis Oosterhout
          Ruiter Schipper Spijker Terpstra Veenstra Wijnberg Zwart Aalbers Blom Bosman Brink Bruins Claassen
          Driessen Evers Gerritsen Haverkamp Hofstra Hoogland Jacobs Keizer Kuipers Lammers Martens Mertens
          Mol Nieuwenhuis Pauw Pronk Ritsema Sanders Scholten Sluiter Snijder Stam Teunissen Tuinstra Valk
          Veen Verbeek Verhagen Vink Vlasman Vonk Westra Wijnen Zijlstra Boersma Dijkman Gerrits Hoogeveen
          Kloosterman Kramer Lubbers Meulenbelt Oudshoorn Rademaker Rietveld Sikkema Stellingwerf Tromp
          Visscher Wesseling Woudstra Ypma Zeeman Baltus Bijl Boon Dam Feenstra Heeringa Jonker Koopman
          Langeveld Meester Nauta Oostra Reitsma Schaap Siersma Steenbergen Terwijn Velthuis Wassenaar
          Wiersma
        `)
      }
    }
  },
  norse: {
    label: 'Norse',
    groups: {
      scandinavian: {
        label: 'Scandinavian',
        feminine: nameList(`
          Astrid Brynja Dagny Freydis Gudrun Helga Ingrid Liv Ragna Sigrid Solveig Thora Ylva Aase Agnete
          Alfhild Asa Aslaug Asta Aud Bergljot Birgit Birgitta Bodil Borghild Dagmar Dagrun Disa Ebba Edda
          Eir Elin Embla Estrid Eydis Freja Frida Gerd Gry Gunhild Gunvor Gyda Hallgerd Halla Hedda Hedvig
          Hege Hilde Hildur Hjordis Idun Inga Ingeborg Ingegerd Inger Ingunn Jorunn Karen Karin Kari Katla
          Kirsten Linnea Lisbet Magnhild Malin Marit Mette Nanna Oda Ragnhild Randi Rannveig Runa Saga Sif
          Signe Sigrun Siv Sunniva Svanhild Synnove Tora Tove Turid Tyra Unn Valborg Vigdis Alva Annika
          Asdis Bera Bjorg Brita Dagfrid Eldrid Erika Geirny Gro Gudny Hallveig Hanna Heidrun Herdis Hrefna
          Jofrid Jonna Kaja Kolfinna Liva Lovisa Maja Marta Maren Oddny Oddrun Ragnfrid Rakel Ronja Sanna
          Selma Signy Sissel Steinunn Stina Sylvi Thordis Thorunn Thyra Torhild Torunn Unni Vanja Vibeke
          Aasta Audhild Elsa Gudlaug Haldis Hallfrid Ingrun Ingvild Jorid Kristin Lene Magna Margit Norunn
          Reidun Rigmor Sigfrid Solrun Svea Tordis Trine Ulla Ulrika Valdis Vilde Viveka Borgny Eyvor
          Gjertrud Hallbjorg Ingfrid Kjersti Lovise Siri Tonje Torgerd Turi Unnur Yrsa Benedikte Cecilie
          Froya Gunnhild Helle Ida Lone Marianne Merete Pernille Ragnheid Sofie Tuva Vigga Ase Ella Hulda
          Iben Johanne Lykke Ottilia Petrine Ragnvor Ellinor Eldbjorg Gunnbjorg Solbjorg Torborg
        `),
        masculine: nameList(`
          Arne Bjorn Einar Erik Gunnar Halvard Ivar Leif Ragnar Sigurd Torvald Ulf Vidar Agnar Alf Anders
          Ansgar Arild Arnbjorn Arvid Asbjorn Asger Askel Audun Axel Bard Bendik Birger Bjarne Bo Bodvar
          Brand Brynjar Dag Eilif Eskil Eyvind Finn Folke Frode Gaute Geir Gisle Gorm Grim Gudmund Gunnstein
          Guttorm Haakon Halfdan Halstein Harald Hauk Helge Hjalmar Hrafn Ingvar Jarl Jens Joar Kare Ketil
          Kjartan Knut Kolbein Lars Magnus Njal Odd Oddvar Olaf Orm Ottar Ragnvald Rolf Rune Rurik Sindre
          Snorre Solve Stein Steinar Sten Stig Sune Svein Sven Sverre Thorbjorn Thorgeir Thorkel Thorstein
          Toke Tor Tore Torgeir Torkil Torleif Tormod Trond Trygve Ulrik Valdemar Vemund Vegard Viggo Yngvar
          Yngve Amund Anund Arnfinn Asmund Atle Baldur Bersi Bjarke Bror Dagfinn Egil Eindride Elling Erlend
          Even Eystein Fridtjof Gard Gest Glum Gunnulf Hallbjorn Hemming Herleif Hrolf Ingemar Jostein
          Kolbjorn Lodin Nils Ove Peder Reidar Roald Runolf Sigmund Sigvald Skule Starkad Steinulf Sveinung
          Toralf Torbjorn Torolf Torstein Ulv Vali Vebjorn Hallgeir Hogni Hrafnkel Ingolf Leidulf Ozur
          Rognvald Saemund Sigtrygg Skeggi Sturla Thrain Ulfar Vigfus Asvald Bolli Dyre Gudbrand Halldor
          Ingebrigt Jomar Magne Oddbjorn Olav Rasmus Sigbjorn Teit Torfinn Ulvar Mikkel Esben Jesper Kasper
          Morten Soren Torben Aksel Eilert Haldan Iver Kjell Ola Per Sigvard
        `),
        surnames: nameList(`
          Arnesen Berg Dahl Eriksson Haugen Lindqvist Nyberg Solberg Strand Vik Holm Lund Aasen Andersen
          Andersson Aune Bakke Bakken Berglund Bergman Bergstrom Birkeland Bjork Bjorklund Blom Bratt Brekke
          Bruun Dahlberg Dahlgren Edvardsen Ek Ekberg Ekdahl Eklund Ekstrom Engberg Engstrom Falk Fjeld
          Fjell Forsberg Fosse Frisk Gran Gronlund Hagen Hallberg Halvorsen Hammar Hansen Hedlund Hedman
          Hellstrom Hermansson Hjort Hoff Holmberg Holmgren Hovland Hult Isaksen Jakobsen Jensen Johansen
          Karlsen Kjeldsen Kristiansen Kvist Larsen Lie Lind Lindahl Lindberg Lindgren Lindholm Lindstrom
          Ljung Lofgren Lundberg Lundgren Lundqvist Moe Moen Myhre Nilsen Nordahl Nordberg Nordin Nordstrom
          Norberg Nyland Nystrom Olsen Ostberg Pedersen Rasmussen Rud Rydberg Sandberg Sandvik Sjoberg Skog
          Skoglund Sollid Stenberg Strom Stromberg Sund Sundberg Svensson Tangen Thorsen Tveit Vang Viken
          Wahl Westberg Wiik Ahlberg Alm Almqvist Asplund Backstrom Bergh Boman Borg Dahlin Eide Ellingsen
          Enger Fagerlund Fjellstad Flaten Grimstad Haug Helland Hovde Jahr Kvam Lien Lunde Myklebust Naess
          Opsahl Ringstad Rolfsen Saeter Seland Skjold Sorensen Stene Tofte Torvik Ulland Vatne Vestby
          Aalberg Aker Berntsen Bjerke Dalen Elvestad Engen Gjerde Grande Hagland Hegg Hjelm Holte Kolstad
          Krog Lyng Mjelde Nesse Nordvik Ostby Ramberg Rindal Rosseland Skaar Solheim Sorlie Stavik Steen
          Storm Sunde Thorvaldsen Tollefsen Ulvang Vinje Voll Wold Bjornstad Einarsen Fredriksen Gundersen
          Haraldsen Ingebretsen Iversen Knudsen Magnussen Mikkelsen Nygaard Olafsen Sigurdsen Svendsen
          Torgersen Arvidsson Bengtsson Bjornsson Dahlqvist Danielsson Einarsson Eklof Fransson Gustafsson
          Hakansson Hallgren Henriksson Ivarsson Jonsson Karlsson Knutsson Lindblom Magnusson Nilsson
          Olofsson Persson Ragnarsson Sigurdsson Sundqvist Thorsson Torkelsson Wikstrom Gunnarsson Leifsson
          Vidarsson Engdahl Granberg Hellberg Ljungberg Nordqvist Sjostrom Soderberg Soderlund Strandberg
          Wallin Ostlund Ekman Lindell Rosen Sahlin Aagaard Abrahamsen Bech Bendtsen Bjerregaard Dahle
          Damgaard Eliasson Fjeldstad Frederiksen Gaarder Hald Hauge Hedberg Hogstad Holst Hovden Jacobsson
          Juhl Kjaer Klausen Krogh Lauritsen Lundeby Madsen Mathiesen Mortensen Norgaard Nyhus Ottesen
          Poulsen Ravn Riis Schou Skov Stromstad Thomsen Ulriksen Valen Vestergaard Wennberg Westergaard
          Ahlgren Bostrom Carlsson Dalgaard Engelsen Hoel Kvale Lindvall Nordlund Ostergaard Sandstrom
          Sjogren Stenstrom Tornqvist Akerlund Bergqvist Fjellheim Haaland Kleppe Rognstad Steinsland
          Tveiten Ulstein
        `)
      }
    }
  },
  slavic: {
    label: 'Slavic',
    groups: {
      russian: {
        label: 'Russian',
        womanSurname: russianFeminine,
        feminine: nameList(`
          Anastasia Anna Alina Alla Darya Ekaterina Galina Inna Irina Kira Ksenia Larisa Lidia Lyudmila
          Marina Nadezhda Natalia Nina Olga Polina Raisa Svetlana Sofya Tamara Tatiana Vera Viktoria Yelena
          Yevgenia Yulia Zhanna Zinaida Zoya Margarita Lyubov Varvara Vasilisa Arina Evdokia Klavdia
          Antonina Agrafena Valeria Yekaterina
        `),
        masculine: nameList(`
          Aleksandr Aleksei Anatoly Andrei Arkady Artem Boris Daniil Denis Dmitri Fyodor Gennady Georgy Gleb
          Grigory Igor Ilya Ivan Kirill Konstantin Lev Leonid Maksim Matvei Mikhail Nikita Nikolai Oleg
          Pavel Pyotr Ruslan Semyon Sergei Stanislav Timofei Vadim Valery Vasily Vitaly Vladimir Vyacheslav
          Yakov Yegor Yevgeny Yuri
        `),
        surnames: nameList(`
          Ivanov Smirnov Kuznetsov Popov Vasiliev Petrov Sokolov Mikhailov Novikov Fedorov Morozov Volkov
          Alekseev Lebedev Semenov Egorov Pavlov Kozlov Stepanov Nikolaev Orlov Andreev Makarov Nikitin
          Zakharov Zaitsev Solovyov Borisov Yakovlev Grigoriev Romanov Vorobyov Sergeev Kuzmin Frolov
          Aleksandrov Dmitriev Korolev Gusev Kiselev Ilyin Maksimov Polyakov Sorokin Vinogradov Belov
          Antonov Tarasov Zhukov Baranov Filippov Komarov Davydov Belyaev Gerasimov Bogdanov Osipov Sidorov
          Matveev Titov Markov Krylov Kulikov Karpov Vlasov
        `)
      },
      ukrainian: {
        label: 'Ukrainian',
        feminine: nameList(`
          Bohdana Daryna Halyna Hanna Iryna Khrystyna Kateryna Lesya Liliya Lyudmyla Marichka Maryna Mariya
          Myroslava Nadiya Nataliya Oksana Olena Olesya Orysia Roksolana Solomiya Svitlana Tetiana Ulyana
          Vira Yaryna Yevheniya Zlata Zoryana Larysa Vasylyna Stefaniya Ivanna Yaroslava Oleksandra
          Valentyna Bozhena Uliana Myrosia Nataliia
        `),
        masculine: nameList(`
          Andriy Bohdan Borys Danylo Dmytro Fedir Hryhoriy Ihor Kostiantyn Maksym Marko Mykhailo Mykola
          Myroslav Nazar Oleh Oleksandr Oleksiy Ostap Pavlo Petro Rostyslav Serhiy Stepan Taras Vasyl
          Volodymyr Vsevolod Yevhen Yuriy Zakhar Arsen Denys Hnat Kyrylo Matviy Orest Svyatoslav Tymofiy
          Vitaliy Yosyp Ivan
        `),
        surnames: nameList(`
          Shevchenko Kovalenko Bondarenko Tkachenko Kravchenko Oliynyk Shevchuk Koval Polishchuk Bondar
          Tkachuk Moroz Marchenko Lysenko Rudenko Savchenko Petrenko Klymenko Pavlenko Kravets Kuzmenko
          Ponomarenko Kharchenko Melnyk Boyko Kovalchuk Sydorenko Levchenko Karpenko Vasylenko Romanenko
          Hrytsenko Zinchenko Ostapenko Yakovenko Nazarenko Fedorenko Didenko Prokopenko Kostenko Danylenko
          Hnatyuk Stetsenko Honchar Kushnir Panchenko Prykhodko Demchenko Yurchenko Lytvyn Skoryk Symonenko
          Holub Kozak Ruban Sirko Bilyk Dmytruk Savchuk Vakulenko Zhuk Melnychuk Nesterenko Ivanenko Fedoruk
          Kyrylenko Bilous Shapoval
        `)
      },
      polish: {
        label: 'Polish',
        womanSurname: polishFeminine,
        feminine: nameList(`
          Agata Agnieszka Aleksandra Alicja Aniela Barbara Beata Bozena Danuta Dorota Edyta Elzbieta Ewa
          Grazyna Halina Iwona Izabela Jadwiga Joanna Jolanta Justyna Kamila Karolina Katarzyna Kinga
          Krystyna Lucja Malgorzata Marta Marzena Monika Patrycja Renata Roza Stanislawa Sylwia Urszula
          Wanda Weronika Wiktoria Zofia Zuzanna Bronislawa Celina Genowefa
        `),
        masculine: nameList(`
          Adam Aleksander Andrzej Antoni Bartosz Bogdan Boleslaw Bronislaw Czeslaw Dariusz Dominik Filip
          Grzegorz Henryk Jacek Jakub Janusz Jaroslaw Jerzy Jozef Kacper Kazimierz Krzysztof Leszek Lukasz
          Maciej Mariusz Mateusz Michal Mieczyslaw Mikolaj Pawel Piotr Przemyslaw Radoslaw Rafal Ryszard
          Slawomir Szymon Tadeusz Tomasz Witold Wladyslaw Wojciech Zbigniew Zygmunt Ignacy
        `),
        surnames: nameList(`
          Nowak Kowalski Wisniewski Wojcik Kowalczyk Kaminski Lewandowski Zielinski Szymanski Wozniak
          Dabrowski Kozlowski Jankowski Mazur Kwiatkowski Krawczyk Piotrowski Grabowski Nowakowski Pawlowski
          Michalski Nowicki Adamczyk Dudek Zajac Wieczorek Jablonski Krol Majewski Olszewski Jaworski Wrobel
          Malinowski Pawlak Witkowski Walczak Stepien Gorski Rutkowski Michalak Sikora Ostrowski Baran Duda
          Szewczyk Tomaszewski Pietrzak Marciniak Wroblewski Zalewski Jakubowski Jasinski Zawadzki Sadowski
          Chmielewski Wlodarczyk Borkowski Czarnecki Sawicki Sokolowski Kubiak Maciejewski Wilk Kalinowski
          Lis Wysocki
        `)
      },
      czech: {
        label: 'Czech',
        womanSurname: czechFeminine,
        feminine: nameList(`
          Alena Anezka Dana Eliska Eva Hana Helena Irena Ivana Jana Jarmila Jitka Katerina Klara Lenka
          Libuse Lucie Ludmila Marketa Marie Martina Michaela Milada Milena Pavla Petra Radka Ruzena Sarka
          Simona Tereza Vendula Veronika Vlasta Zdenka Zuzana Blanka Bohumila Jindriska Kveta Libena
          Miroslava Stepanka Dagmar
        `),
        masculine: nameList(`
          Ales Antonin Bohumil Bohuslav Bretislav Dalibor Frantisek Ivo Jaromir Jaroslav Jindrich Jiri Josef
          Karel Ladislav Lubomir Lubos Lukas Matej Milan Miloslav Miroslav Ondrej Otakar Petr Premysl Radek
          Radim Rudolf Stepan Svatopluk Tomas Vaclav Vit Vojtech Zbynek Zdenek Zikmund Libor Kamil Bedrich
          Vratislav Oldrich
        `),
        surnames: nameList(`
          Novak Svoboda Novotny Dvorak Cerny Prochazka Kucera Vesely Horak Nemec Pokorny Marek Pospisil
          Hajek Kral Jelinek Ruzicka Benes Fiala Sedlacek Dolezal Zeman Kolar Navratil Cermak Vanek Urban
          Blazek Kriz Kovar Kratochvil Bartos Vlcek Polak Musil Kopecky Simek Konecny Maly Holub Stastny
          Stepanek Kadlec Dostal Soukup Marsik Sykora Mares Valenta Moravec Tichy Kubicek Vavra Hruby Zak
          Matousek Pesek Hlavacek Bures Janda Skala Bednar Vacek Rehak Ptacek Kohout Kubat Danek Liska Hanak
        `)
      },
      southSlavic: {
        label: 'Serbian, Croatian and Slovene',
        feminine: nameList(`
          Ana Anica Biljana Bojana Branka Danica Dragana Gordana Ivana Jadranka Jasmina Jelena Jovana
          Katarina Ljiljana Ljubica Marija Maja Milica Mirjana Natasa Nevena Olivera Radmila Ruzica Sanja
          Slavica Snezana Sonja Svetlana Tamara Tijana Vesna Vida Zorana Zorica Dunja Iskra Kosara Mila Neda
          Stana Zlata Desanka Mara
        `),
        masculine: nameList(`
          Aleksandar Andrija Bojan Branimir Branko Darko Dejan Dragan Dusan Goran Ivo Jovan Kresimir Lazar
          Luka Marko Milan Milos Miodrag Mirko Nebojsa Nemanja Nikola Ognjen Petar Predrag Radomir Slavko
          Srdjan Stjepan Tihomir Tomislav Uros Vladan Vuk Zarko Zdravko Zoran Zvonimir Danilo Dimitrije
          Djordje Ilija Ivica Josip Nenad Pavle Stevan Vojislav
        `),
        surnames: nameList(`
          Jovanovic Petrovic Nikolic Markovic Djordjevic Stojanovic Ilic Stankovic Pavlovic Popovic Zivkovic
          Todorovic Kovacevic Lazic Simic Tomic Ristic Kostic Mitrovic Savic Lukic Jankovic Vasic Horvat
          Kovac Babic Maric Juric Knezevic Vukovic Matic Bozic Blazevic Grgic Kralj Tomasevic Perkovic
          Vidovic Rukavina Sostaric Baric Brkic Cvitanovic Dragic Filipovic Galic Ivancic Klaric Lovric
          Mandic Petric Vlahovic Zupan Mlakar Kos Potocnik Golob Vidmar Bizjak Hribar Kovacic Krajnc Rozman
          Sever Turk Lesjak Dolenc
        `)
      }
    }
  },
  mediterranean: {
    label: 'Mediterranean',
    groups: {
      italian: {
        label: 'Italian',
        feminine: nameList(`
          Alessia Chiara Daria Giulia Livia Paola Serena Valentina Lucia Elena Adriana Agata Alessandra
          Antonella Arianna Benedetta Bianca Carlotta Cecilia Cinzia Concetta Costanza Domenica Elisabetta
          Federica Filomena Fiorella Flavia Francesca Gaia Gemma Gianna Ilaria Ludovica Maddalena Margherita
          Mirella Ornella Patrizia Raffaella Rosella Silvana Simona Tiziana Viviana Ambra Annunziata Assunta
          Azzurra Brunella Clelia Donatella Fiamma Graziella Iolanda Isotta Loredana Marzia Nicoletta Orsola
          Rosaria Vittoria Teodora Lavinia Allegra Beatrice Giovanna
        `),
        masculine: nameList(`
          Alessandro Cosimo Dario Emilio Fabio Lorenzo Matteo Nico Stefano Adriano Agostino Aldo Ambrogio
          Angelo Benedetto Bruno Carlo Cesare Claudio Corrado Cristiano Damiano Daniele Davide Domenico
          Donato Edoardo Elio Enrico Enzo Ezio Federico Filippo Flavio Francesco Gabriele Giacomo Gianluca
          Gino Giorgio Giovanni Giulio Giuseppe Guido Ignazio Jacopo Leonardo Leone Lucio Luigi Marcello
          Marco Massimo Mauro Michele Paolo Pasquale Piero Pietro Raimondo Riccardo Rocco Salvatore Samuele
          Saverio Silvio Simone Tiziano Tobia Tommaso Ugo Umberto Valerio Vincenzo Vito Gaetano Gennaro
          Ottavio Sebastiano Zaccaria
        `),
        surnames: nameList(`
          Bellini Ferrante Lombardi Marino Rinaldi Costa Abate Accardi Amato Arena Barone Basile Benedetti
          Bianchi Bonetti Borrelli Bruno Caputo Caruso Cattaneo Cavalli Colombo Conti Esposito Fabbri Farina
          Ferrari Ferraro Fiore Fontana Gallo Gatti Gentile Giordano Greco Leone Longo Mancini Mancuso
          Marchetti Martinelli Moretti Negri Orsini Pace Pagano Palmieri Parisi Pellegrini Piazza Puglisi
          Ricci Rizzo Romano Rossi Russo Salvi Santoro Sartori Testa Villani Vitale Zanetti Battaglia
          Belmonte Benvenuti Calabrese Capello Carbone Castellano Ciampi Corsi Ferrara Filippi Galli Grasso
          Guerra Lanza Lazzari Lombardo Luciani Mariani Martini Mazza Messina Monti Neri Palumbo Ricciardi
          Riva Rizzi Rossetti Sala Serra Sorrentino Valentini Vitali Zanella Albanese Donati Marchesi
          Ruggiero Spina Tedesco D'Angelo D'Amico
        `)
      },
      spanish: {
        label: 'Spanish',
        feminine: nameList(`
          Beatriz Ines Lucia Marisol Elena Valentina Adela Alba Amparo Anabel Blanca Camila Carmen Catalina
          Celeste Consuelo Dolores Esperanza Fernanda Gabriela Graciela Guadalupe Inmaculada Jimena Josefina
          Laia Leticia Lola Lorena Luz Macarena Mercedes Milagros Montserrat Nerea Nieves Nuria Paloma Pilar
          Raquel Rocio Rosalia Rosario Soledad Teresa Ximena Aitana Ainhoa Begona Carolina Encarna Estela
          Eulalia Itziar Maite Maribel Martina Natividad Paz Remedios Socorro Yolanda Lourdes Marina Manuela
        `),
        masculine: nameList(`
          Joaquin Rafael Tomas Adolfo Alejandro Alfonso Alonso Alvaro Andres Armando Arturo Baltasar
          Bartolome Carlos Diego Esteban Felipe Fernando Gaspar Gerardo Gonzalo Guillermo Ignacio Iker Inigo
          Javier Jorge Leandro Luis Manuel Miguel Nicolas Pablo Pedro Ramon Raul Ricardo Rodrigo Ruben
          Santiago Sergio Vicente Xavier Agustin Amador Benicio Calixto Clemente Emiliano Gervasio Horacio
          Lazaro Lisandro Marcos Octavio Patricio Ramiro Rogelio Tadeo Ulises Hernan Jaime Mateo Ernesto
        `),
        surnames: nameList(`
          Navarro Ortega Serrano Vidal Albero Galvan Aguilar Alvarez Arias Avila Bernal Bustos Caballero
          Calvo Campos Cano Cardona Carrera Castillo Castro Cervantes Cordero Cortes Crespo Cruz Delgado
          Diaz Dominguez Duran Espinosa Estrada Fernandez Fuentes Garcia Gomez Guerrero Guzman Herrera
          Hidalgo Ibarra Iglesias Leon Lopez Lozano Lucero Marin Marquez Medina Mendez Mendoza Molina
          Montalvo Morales Moreno Nunez Pastor Perez Ponce Prieto Ramirez Ramos Rios Robles Romero Rubio
          Ruiz Salazar Sanchez Soler Soto Torres Valdez Vargas Vega Velasco Zamora Acosta Alonso Aranda
          Arroyo Benitez Bravo Cabrera Carrasco Contreras Escobar Figueroa Gallardo Gil Ibanez Lara Luna
          Maldonado Miranda Montes Mora Ochoa Pacheco Padilla Paredes Quiroga Rivas Rojas Sandoval Suarez
          Toledo Urrutia Valencia Varela Zapata
        `)
      },
      portuguese: {
        label: 'Portuguese',
        feminine: nameList(`
          Joana Leonor Madalena Mariana Rafaela Filipa Margarida Rosa Catarina Sara Daniela Alexandra
          Antonia Ines Beatriz Benedita Iria Matilde Carolina Teresa Lucia Rita Ana Sofia Clara Laura Helena
          Marta Isabel Constanca Vitoria Leticia Gabriela Adelaide Alice Aurora Bianca Diana Fernanda Graca
          Jacinta Luisa Mafalda Olivia Patricia Raquel Sonia Tatiana Vera Yara
        `),
        masculine: nameList(`
          Afonso Duarte Fabricio Goncalo Joao Rui Tiago Vasco Antonio Bernardo Diogo Eduardo Francisco
          Guilherme Henrique Joaquim Jorge Lourenco Manuel Martim Miguel Nuno Paulo Pedro Rafael Ricardo
          Rodrigo Salvador Sebastiao Simao Tomas Vicente Andre Artur Bruno Caetano Fernao Gaspar Hugo
          Leonardo Lucas Mateus Renato Sergio Tobias Valter Xavier
        `),
        surnames: nameList(`
          Costa Almeida Azevedo Barbosa Barros Cardoso Carvalho Coelho Cunha Faria Ferreira Freitas Lima
          Lopes Machado Magalhaes Matos Monteiro Moura Nogueira Oliveira Pinheiro Ribeiro Rocha Sousa
          Teixeira Vieira Pereira Pinto Santos Silva Correia Mendes Martins Gomes Fernandes Goncalves
          Marques Alves Araujo Antunes Baptista Borges Brandao Cabral Calado Campos Castro Cerqueira Dias
          Esteves Figueiredo Fonseca Gaspar Guerreiro Leal Loureiro Macedo Medeiros Morais Nunes Pacheco
          Paiva Pires Quintela Ramos Reis Sampaio Seixas Simoes Soares Tavares Valente Vasconcelos Veloso
        `)
      },
      greek: {
        label: 'Greek',
        womanSurname: greekFeminine,
        feminine: nameList(`
          Despina Eleni Evangelia Ioanna Kalliope Katerina Melina Nefeli Thalia Xanthe Zoe Chrysa Dimitra
          Fotini Georgia Irini Myrto Niki Paraskevi Rhea Stavroula Vasiliki Athina Danae Effie Eirini Elpida
          Kassandra Konstantina Lydia Maria Marina Olympia Persefoni Sofia Theodora Anastasia Agapi Antigone
          Ariadne Artemis Calliope Daphne Eugenia Panagiota Penelope
        `),
        masculine: nameList(`
          Alexios Andreas Christos Dimitris Georgios Ioannis Konstantinos Leonidas Nikos Panos Spyros
          Stavros Theodoros Yannis Alekos Kostas Lefteris Manolis Petros Thanos Vangelis Achilleas Angelos
          Aristidis Evangelos Fotis Giorgos Ilias Kyriakos Lambros Markos Michalis Nektarios Odysseas Pavlos
          Periklis Sotiris Stelios Takis Vasilis Xenophon Christoforos Emmanouil Haris Iason Kleon Miltiadis
          Orestis
        `),
        surnames: nameList(`
          Andreadis Christou Demetriou Georgiou Karalis Lambrou Makris Nikolaidis Pappas Petridis Stavrou
          Vlachos Papadopoulos Papadakis Konstantinidis Alexiou Angelopoulos Antonopoulos Athanasiou
          Dimitriou Galanis Ioannou Kalogeropoulos Karagiannis Katsaros Kotsis Kyriakou Lazaridis Manolakis
          Mavros Michailidis Nikolaou Oikonomou Panagiotopoulos Papageorgiou Pavlidis Raptis Sarris Spanos
          Theodorou Triantafyllou Tsakiris Vasileiou Xenakis Zervas Anagnostou Balaskas Chatzis Daskalakis
          Economou Fotopoulos Giannakis Kanellopoulos Kokkinos Kostopoulos Liakos Mylonas Rigas Samaras
          Stathopoulos Tzanetakis Vardakis Zografos
        `)
      }
    }
  },
  eastAsian: {
    label: 'East Asian',
    groups: {
      chinese: {
        label: 'Chinese',
        feminine: nameList(`
          Meiling Xiaoyu Xiulan Yuxin Ruoxi Jiayi Shuyi Yutong Zihan Aiyun Baoyu Chunhua Fanghua Guiying
          Haiyan Hongmei Huifang Jiahui Jingyi Lihua Liying Meihua Mingzhu Qiuyue Ruolan Shuhua Shuying
          Wanting Wenjing Xiaohong Xiaoli Xiaomei Xiaoyan Xinyi Xueying Yanling Yaqi Yifei Yingying Yuhan
          Yujie Yulan Yuqi Yuyan Zhiling Shiyu Siyu Mengyao Jingwen Lanfang Qingyi Chenxi Anqi Yiran Xinyu
          Huiyu Lijuan Shufen Suying Wenxin Xiaojing Yanhong Yuemei Zhenzhen Lan Mei Jing Ying Ling
        `),
        masculine: nameList(`
          Bowen Dawei Haoran Haoyu Hongwei Jianguo Jiahao Jianhua Jinlong Junjie Kaiwen Lixin Mingyu Minghao
          Qiming Ruihan Shaowei Shengli Tianyi Weiming Wenbo Xiaobo Xiaolong Yichen Yifan Yongjun Yuchen
          Yuhang Yunfei Zhenyu Zhihao Zhiwei Zihao Zimo Haoyang Jiaming Junhao Longfei Pengfei Renjie
          Tianyou Wenhao Xiaodong Xingyu Yanbo Yifeng Yuxuan Zhanpeng Zhiyuan Guowei Huaqiang Jiancheng
          Lianjie Mingjie Shiyang Weidong Wenjun Xuefeng Yunlong Deming Fengyi Guoliang Chao Feng Gang Jian
          Jun Kai Lei Long Qiang Tao Wei Yong
        `),
        surnames: nameList(`
          Wang Li Zhang Liu Chen Yang Huang Zhao Wu Zhou Xu Sun Ma Zhu Hu Guo He Gao Lin Luo Zheng Liang Xie
          Song Tang Han Feng Deng Cao Peng Zeng Xiao Tian Dong Yuan Pan Cai Jiang Yu Du Ye Cheng Wei Su Lu
          Ding Ren Shen Yao Cui Zhong Tan Fan Jin Shi Liao Jia Xia Fu Fang Bai Zou Meng Xiong Qin Qiu Hou
          Xue Yan Duan Lei Long Shao Wan Qian Tao Mo Kong Hao Gu Mao Yin Chang Kang Dai Yi Ni Qi Zhuang Lan
          Lai Ou Bao Shang Mei Wen Tong Ge Xing An Chu Hua Rao Pang Yue Mu Bian Jiao Cen Lou Gong Ruan Yun
          Che Shu Ji Ling Chai Huo Pei Ai Qu Sheng Zuo Leng Gan Nie Zhan
        `)
      },
      japanese: {
        label: 'Japanese',
        feminine: nameList(`
          Aiko Akane Akemi Akiko Ami Asuka Ayaka Ayako Ayame Chiaki Chie Chihiro Chiyo Emi Eri Fumiko Hana
          Hanae Haruka Haruko Hikari Hina Hiromi Hitomi Honoka Kaede Kana Kaori Kasumi Kazuko Keiko Kiyoko
          Kokoro Kumiko Mai Maki Mami Mana Mao Mariko Masako Mayu Megumi Michiko Midori Mika Miki Minako
          Misaki Mitsuko Miyuki Momoko Nanami Naoko Natsuki Noriko Rei Reiko Rin Sachiko Sakura Sayaka
          Setsuko Shiori Suzu Takako Tomoko Tsubaki Yoko Yui Yuki Yukiko Yumi Yuna Yuriko Haruna Kanon Mio
          Riko Saki Wakana Yoshiko
        `),
        masculine: nameList(`
          Akio Akira Atsushi Daichi Daisuke Eiji Fumio Goro Hajime Haruki Haruto Hayato Hideaki Hideo Hiroki
          Hiroshi Hiroto Hisashi Ichiro Isamu Jiro Jun Kaito Katsuo Kazuki Kazuo Kei Keisuke Kenji Kenta
          Koji Kosuke Kota Makoto Masaru Masato Minoru Naoki Noboru Osamu Renji Ren Riku Ryo Ryota Ryuji
          Satoshi Shigeru Shin Shinji Shota Susumu Tadashi Takashi Takeshi Takumi Taro Tatsuya Tetsuya
          Tomoya Toru Yasuo Yoshiro Yusuke Yuto Yuji Kenshin Sota Tsubasa Yamato Shun
        `),
        surnames: nameList(`
          Sato Suzuki Takahashi Tanaka Watanabe Ito Yamamoto Nakamura Kobayashi Kato Yoshida Yamada Sasaki
          Yamaguchi Matsumoto Inoue Kimura Hayashi Shimizu Yamazaki Mori Abe Ikeda Hashimoto Yamashita
          Ishikawa Nakajima Maeda Fujita Ogawa Goto Okada Hasegawa Murakami Kondo Ishii Saito Sakamoto Endo
          Aoki Fujii Nishimura Fukuda Ota Miura Fujiwara Okamoto Matsuda Nakagawa Nakano Harada Ono Tamura
          Takeuchi Kaneko Wada Nakayama Ishida Ueda Morita Hara Shibata Sakai Kudo Yokoyama Miyazaki
          Miyamoto Uchida Takagi Ando Taniguchi Maruyama Imai Takada Fujimoto Takeda Murata Ueno Sugiyama
          Masuda Sugawara Hirano Otsuka Chiba Kubo Matsui Iwasaki Sakurai Kinoshita Noguchi Matsuo Nomura
          Kikuchi Sano Onishi Sugimoto Arai Hamada Ichikawa Furukawa Mizuno Komatsu Shimada Kojima Takano
          Yamauchi Nishida Akiyama Hoshino Kawaguchi Kitamura Nagai Tsuchiya Amano Hirata Kawamura Okabe
          Shinohara
        `)
      },
      korean: {
        label: 'Korean',
        feminine: nameList(`
          Ara Bora Chaewon Dahye Dasom Eunji Eunbi Gaeun Haeun Haneul Hayoung Hyejin Hyeri Hyunjoo Jieun
          Jihye Jisoo Jiwoo Jiyeon Jiyoung Juhee Minji Minseo Minyoung Nari Sena Seoyeon Seoyun Soojin Sohee
          Somin Subin Sujin Sunhee Sunmi Yeji Yejin Yerin Yoojin Yoona Yunhee Areum Boram Chaeyoung Dain
          Eunseo Gayoung Hyesoo Hyunji Inha Jaehee Jiah Joohyun Kyungmi Mijin Miyoung Nayeon Saerom Seulgi
          Sooah Sooyoung Yeonhee Youngmi Hyesun Mirae
        `),
        masculine: nameList(`
          Byungho Chanwoo Daehyun Dongha Donghyun Dongwook Doyun Gunwoo Hojun Hyunwoo Hyunsoo Insoo Jaeho
          Jaehyun Jaewon Jihoon Jinho Jinwoo Joonho Junseo Junyoung Kangmin Kyungho Minho Minjun Minsoo
          Minwoo Sangwoo Sanghoon Seojun Seungho Seunghyun Seungmin Siwoo Sungho Sungjin Sungmin Taehyun
          Taeyang Wonjae Woojin Yeonwoo Yongsu Youngho Yunho Chulsoo Daeho Dongjun Hyukjin Jaesung Jiho
          Jongmin Joowon Kihoon Myungsoo Sangmin Seokjin Sunghoon Taewoo Wonbin Yoonseok Hangyeol Jaemin
          Juwon Minhyuk Sejun
        `),
        surnames: nameList(`
          Kim Lee Park Choi Jung Kang Cho Yoon Jang Lim Han Oh Seo Shin Kwon Hwang Ahn Song Jeon Hong Yoo Ko
          Moon Yang Son Bae Baek Heo Nam Shim Noh Ha Kwak Sung Cha Joo Woo Koo Min Ryu Na Jin Ji Uhm Chae
          Won Chun Bang Gong Hyun Ham Byun Yeom Yeo Choo Do Seok Seol Gil Yeon Wi Pyo Myung Ki Ban Ra Geum
          Ok Yook Maeng Tak Eun Bong Namgung Hwangbo Jegal Seonu
        `)
      }
    }
  },
  invented: { label: 'Invented (fantasy and science fiction)' }
};
