from andes import osm, raw

ways = osm(
    raw / 'ways.json',
    '''(way[highway][ref~"G-2|G-3|G-455|G-421|G-46"](-33.85,-70.56,-33.09,-70.04);way[highway][name~"Farellones|Mina Los Bronces|Embalse El Yeso|Camino al Volcán|Camino Los Bronces|Camino a Valle Nevado",i](-33.85,-70.56,-33.09,-70.04);way[highway](-33.657,-70.367,-33.615,-70.342);way[building](-33.657,-70.367,-33.615,-70.342);way[leisure=park](-33.657,-70.367,-33.615,-70.342););out geom;''',
)
names = osm(
    raw / 'names.json',
    '''(node[natural=peak][name](-33.94,-70.6,-33.04,-69.84);node[place][name](-33.85,-70.5,-33.09,-70.08);nwr[name](-33.650,-70.363,-33.628,-70.345););out center;''',
)
