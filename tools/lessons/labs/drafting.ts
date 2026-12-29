import type {Example,Pair} from './cases.js'

export const subject:Pair=['工程制图与机械制图','Engineering drawing']
export const examples:Record<string,Example>={
  firstangle:{
    setup:['底座从前到后 60 mm。竖直底孔距前缘 18 mm，距左端 56 mm。俯视图放在主视图下方，左视图放在右方。',
      'The base is 60 mm deep. Its vertical hole is 18 mm from the front and 56 mm from the left end. The top view goes below the front view and the left view to its right.'],
    ask:['从左看，底孔轴线距图的左边多远？在左视图下沿标一下。','How far from the left edge of the left view is the vertical bore axis? Mark it.'],
    lecture:[
      ['从左往右看，离你最近的是底座左端。零件的前缘在图的右边。孔轴距右边 18，距左边就是 42 mm。','Look from the left end. The front edge is on your right. The axis is 18 mm from that edge, so it is 42 mm from the left.',undefined,'side'],
      ['退到斜上方。台面上这个孔竖着钻，耳板上的孔横着钻。先只跟着台面上的孔。','Move up to an oblique view. The hole in the base runs vertically. The eye runs horizontally. First follow the hole in the base.','start','dia'],
      ['正对前面。底孔被挡住，只能画两条虚线。它的轴距左端 56 mm。沿着蓝线往下找俯视图的圆心。','Face the front. Two dashes mark the hidden walls. The axis is 56 mm from the left end. Follow the blue line down to its center in the top view.','front','edge'],
      ['现在从上往下看。俯视图的下边就是前缘。从圆心向右走，碰到 45 度折线，再直上。','Look straight down. The bottom of the top view is the front edge. Go right from the center to the 45 degree line, then go straight up.','top','front'],
      ['到了左视图，蓝线穿过孔轴。折转前后保留同一个宽度，图下方的前缘转到了图的右边。','The line meets the bore axis in the left view. The turn preserves depth and takes the front edge from the bottom to the right.','left','side'],
      ['只把底孔往后挪，距前缘改成 42 mm。主视图的虚线没动，左视图的孔轴移到距左边 18 mm。','Move the hole back to 42 mm from the front. The dashes in the front view stay put. The axis in the left view moves to 18 mm from the left.','left','side',{front:42}],
      ['改看耳孔，圆口出现在主视图。俯视图上，两条虚线沿前后方向贯穿耳板。','Switch to the eye. Its circle appears in the front view. In the top view, two dashed lines run from front to back through the lug.','front','eye',{feature:1}],
      ['回到底孔。拖实体转一圈，图纸保持原位。再在俯视图里左右拖动圆心，这次哪一幅图不变？','Back to the base hole. Orbit the part and the sheet stays fixed. Now drag the center left and right in the top view. Which view stays unchanged?','end','side',{feature:0}],
    ],
  },
  sectioncut:{
    setup:['底座上有一个圆凸台。小孔直径 20 mm，上面的平底沉孔直径 32 mm，两孔共轴。沿 A–A 剖开，从前往后看。',
      'A round boss sits on the base. The 20 mm bore and the 32 mm counterbore share one axis. Cut along A–A and look from the front.'],
    ask:['剖切面在轴前 6 mm。小孔在切面上开了多宽？','The plane is 6 mm in front of the axis. How wide is the cut across the small bore?'],
    lecture:[
      ['小孔的开口是 16 mm。看俯视图，橙线的两个端点都在小圆上，圆心却没有落在这条线上。','The opening spans 16 mm. In the top view both ends of the orange line lie on the small circle, but the line misses the center.',undefined,'opening'],
      ['把剖切面移到凸台前。我们切到了底座，没切到凸台。凸台是身后的轮廓，能看见，没有斜线。','Move the plane in front of the boss. It cuts the base and misses the boss. The boss is visible beyond the plane, without hatching.','end','area',{offset:-25,feature:2}],
      ['换成断面图，只留刀口经过的材料。凸台的轮廓消失了，底座的斜线原地不动。','Show just the cut face. The outline of the boss disappears. The hatched base stays exactly where it was.','end','area',{mode:1}],
      ['回到剖视图，移到轴前 10 mm。上面的大孔已经打开，下面的小孔刚好相切，开口宽仍是零。','Return to the section view, 10 mm in front of the axis. The larger recess is open. The plane only touches the smaller bore, so its width is still zero.','end','state',{offset:-10,feature:0,mode:0}],
      ['回到轴前 6 mm。蓝三角的斜边是半径 10，短边是偏距 6。另一条直角边长 8，左右合起来正好 16 mm。','Back at 6 mm, the blue triangle has hypotenuse 10 and one leg 6. The other leg is 8. Both halves together span 16 mm.','end','opening',{offset:-6}],
      ['过轴时橙线才成为直径。小孔宽 20，沉孔宽 32 mm。斜线只留在材料上，两个孔里都是空白。','Only on the axis does the chord become a diameter. The bore spans 20 mm and the recess 32 mm. Neither hole carries hatching.','end','counter',{offset:0,feature:1}],
      ['再移到轴后 6 mm，小孔又回到 16 mm。试着上下拖 A–A 线，观察两个孔会不会同时合上。','Move 6 mm behind the axis. The small opening returns to 16 mm. Slide A–A up and down. Do the two openings close at the same time?','end','opening',{offset:6,feature:0}],
    ],
  },
  explodedfit:{
    setup:['肩轴的粗段长 36 mm。定距环厚 3 mm，贴着轴头。槽轮宽 30 mm，装在环和座板之间。沿轴装到首次接触并保持。',
      'The shoulder is 36 mm long. A 3 mm spacer rests against the pin head. The 30 mm wheel goes between spacer and plate. Push the parts together to first contact and hold the pin.'],
    ask:['装回去以后，槽轮能沿轴从一头滑到另一头多远？','Once assembled, how far can the wheel slide from one end to the other?'],
    lecture:[
      ['槽轮能滑 3 mm。轴肩已经贴住座板。肩长 36，环和轮合起来只占 33，余下的是槽轮能走的路。','The wheel can slide 3 mm. The shoulder rests on the plate. The ring and wheel take up 33 of the 36 mm, leaving 3 mm for travel.',undefined,'play'],
      ['拆开来看。顺着点画线，肩轴先穿定距环，再穿槽轮。只有最细的导向端能进入座孔。','Pull the parts apart. Follow the centerline. The pin passes through the spacer, then the wheel. Only its narrow tip fits into the plate.','start','right',{part:0}],
      ['把爆炸图多拉开 6 mm。图上，槽轮到座板的距离从 21 变成 27 mm。四个零件的尺寸都没变。','Add 6 mm of exploded spacing. The drawn gap to the plate grows from 21 to 27 mm. None of the four parts has changed size.','start','right',{spread:24,part:2}],
      ['装回到止点，右侧只剩 3 mm。刚才为了分清零件多留的那段空白，装好后消失了。','Return to the stop. The right gap is just 3 mm again. The extra distance that helped separate the parts is gone.','end','right'],
      ['把槽轮推向座板。右边的缝合上，左边露出 3 mm。总游隙等于左右间隙的和。','Push the wheel to the plate. The right gap closes and 3 mm opens on the left. Total play is the sum of both gaps.','end','left',{push:100}],
      ['换成 6 mm 厚的定距环。环和轮正好占满 36 mm。轮端和轴肩同时碰到座板，推不动了。','Fit a 6 mm spacer. Ring and wheel fill the entire 36 mm. Rim and shoulder meet the plate together. There is no room to slide.','end','play',{ring:6,push:0,part:1}],
      ['再把肩长缩到 34 mm。槽轮先碰到座板，轴肩还差 2 mm。这个负的余量表示装不到位，刚性零件不会穿进彼此。','Shorten the shoulder to 34 mm. The wheel hits the plate first. Its 2 mm shortfall keeps the shoulder off the plate. Rigid parts cannot overlap.','end','miss',{shoulder:34,part:0}],
      ['换回原件。试着拖蓝点拆装，点件号追踪零件。装回去以后，左右推一推槽轮。','Restore the original dimensions. Drag the blue handle to separate or return the parts. Tap a number to track a part, then slide the assembled wheel.','end','play',{shoulder:36,ring:3,spread:18,part:2}],
    ],
  },
}
