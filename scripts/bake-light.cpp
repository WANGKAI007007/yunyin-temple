// Offline hemispherical visibility. Input is the little-endian stream from
// bake-light.mjs. No renderer, graphics drivers or network connection required.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <vector>
#include <cstdint>
#include <string>
using namespace std;
struct V{
 float x,y,z;
 float axis(int i)const{return i==0?x:i==1?y:z;}
 V operator+(V b)const{return{x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return{x-b.x,y-b.y,z-b.z};}
 V operator*(float k)const{return{x*k,y*k,z*k};}
 float dot(V b)const{return x*b.x+y*b.y+z*b.z;}
 V cross(V b)const{return{y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
 V unit()const{return *this*(1.f/sqrtf(max(1e-19f,dot(*this))));}
};
struct Vertex{V p,n,c;float u,v,tag;};
struct Face{V p,u,v,centre;};
struct Bounds{
 V a{1e8f,1e8f,1e8f},b{-1e8f,-1e8f,-1e8f};
 void grow(V p){
  a={min(a.x,p.x),min(a.y,p.y),min(a.z,p.z)};
  b={max(b.x,p.x),max(b.y,p.y),max(b.z,p.z)};
 }
 bool hits(V p,V k,float r)const{
  float x=(a.x-p.x)*k.x,X=(b.x-p.x)*k.x;
  float y=(a.y-p.y)*k.y,Y=(b.y-p.y)*k.y;
  float z=(a.z-p.z)*k.z,Z=(b.z-p.z)*k.z;
  return max(max(min(x,X),min(y,Y)),max(0.f,min(z,Z)))<=min(min(max(x,X),max(y,Y)),min(r,max(z,Z)));
 }
};
struct Node{Bounds box;int start=0,len=0,right=0;};
vector<Face> faces;
vector<Node> nodes;
int split(int lo,int hi){
 int id=nodes.size();nodes.emplace_back();
 Bounds centres,box;
 for(int i=lo;i<hi;i++){
  auto &f=faces[i];box.grow(f.p);box.grow(f.p+f.u);box.grow(f.p+f.v);centres.grow(f.centre);
 }
 nodes[id]={box,lo,hi-lo,0};
 if(hi-lo>7){
  V s=centres.b-centres.a;
  int axis=s.x>s.y?(s.x>s.z?0:2):(s.y>s.z?1:2);
  int mid=(lo+hi)/2;
  nth_element(faces.begin()+lo,faces.begin()+mid,faces.begin()+hi,[axis](const Face&a,const Face&b){return a.centre.axis(axis)<b.centre.axis(axis);});
  split(lo,mid);int right=split(mid,hi);
  nodes[id].right=right;
 }
 return id;
}
bool blocked(V p,V d,float reach){
 V inv{1.f/(d.x+1e-18f),1.f/(d.y+1e-18f),1.f/(d.z+1e-18f)};
 int st[40]={0},count=1;
 while(count){
  int id=st[--count];const auto&n=nodes[id];
  if(!n.box.hits(p,inv,reach))continue;
  if(n.right){st[count++]=n.right;st[count++]=id+1;continue;}
  for(int i=n.start;i<n.start+n.len;i++){
   const auto &f=faces[i];
   V a=d.cross(f.v),o=p-f.p;
   float det=a.dot(f.u);
   if(fabsf(det)<1e-10f)continue;
   float u=a.dot(o)/det;
   if(u<0||u>1)continue;
   V b=o.cross(f.u);
   float v=b.dot(d)/det;
   if(v>=0 && u+v<=1){
    float t=b.dot(f.v)/det;
    if(t>.001f&&t<reach)return true;
   }
  }
 }
 return false;
}
using Byte=uint8_t;
static Byte shade(V p,V n,int count,bool floor){
 if(n.dot(n)<.2f)return 255;
 n=n.unit();
 V w=(fabsf(n.y)<.9f?V{0,1,0}:V{1,0,0}).cross(n).unit(),h=w.cross(n);
 float strength=0;
 for(int i=0;i<count;i++){
  float u=(i+.5f)/count,a=i*2.39996323f;
  V d=(w*cosf(a)+h*sinf(a))*sqrtf(u)+n*sqrtf(1-u);
  float reach=floor? (i%3==0?.43f:i%3==1?1.65f:4.7f) : (i%3==0?.086f:i%3==1?.29f:.94f);
  if(blocked(p,d,reach))strength++;
 }
 float vis=1.f-strength/count;
 return Byte(255.f*(.17f+.83f*vis*vis)+.45f);
}
template<class T>void read(FILE*in,T*p,size_t n){
 if(fread(p,sizeof(T),n,in)!=n){fprintf(stderr,"Invalid geometry input\n");exit(1);}
}
// Freestanding studio edition. Write one visibility byte per vertex.
static int study(const char* src, const char* dst) {
  auto in=fopen(src,"rb"); if (!in) return 1;
  uint32_t n,m;read(in,&n,1); read(in,&m,1);
  if (!n || n>2000000 || !m || m>9000000 || m%3) return 1;
  vector<V> pos(n),norm(n);
  vector<uint32_t> idx(m);
  read(in,pos.data(),n); read(in,norm.data(),n); read(in,idx.data(),m);
  fclose(in);
  for(unsigned i=0;i<m;i+=3) {
    const V a=pos.at(idx[i]), b=pos.at(idx[i+1]), c=pos.at(idx[i+2]);
    faces.push_back({a,b-a,c-a,(a+b+c)*(1.f/3.f)});
  }
  split(0,faces.size());
  vector<float> factor(n),sum(n);
  vector<int> counts(n);
  #pragma omp parallel for schedule(dynamic,128)
  for(int i=0;i<(int)n;i++){
    // Two-sided silk and the edges of the halo sometimes have reversed
    // winding. Avoid burning an opaque shadow into the visible face.
    V d=norm[i];
    Byte q=shade(pos[i]+d*.003f,d,24,false);
    if(q<106)q=max(q,shade(pos[i]-d*.003f,d*(-1.f),12,false));
    factor[i]=q;
  }
  // Smooth along the indexed surfaces only; preserve narrow inlaid strokes.
  for(unsigned k=0;k<3;k++){
    fill(sum.begin(),sum.end(),0);fill(counts.begin(),counts.end(),0);
    for(unsigned i=0;i<m;i+=3) for(unsigned j=0;j<3;j++) {
      auto a=idx[i+j], b=idx[i+(j+1)%3];
      if(norm[a].dot(norm[b])<.48f)continue;
      sum[a]+=factor[b]; sum[b]+=factor[a];counts[a]++;counts[b]++;
    }
    for(unsigned i=0;i<n;i++) if(counts[i])factor[i]=.29f*factor[i]+.71f*sum[i]/counts[i];
  }
  vector<Byte> out(n);
  for(unsigned i=0;i<n;i++)out[i]=Byte(min(255.f,factor[i]+.5f));
  auto file=fopen(dst,"wb");if(!file)return 1;
  bool ok=fwrite(out.data(),1,n,file)==n;
  return fclose(file)!=0 || !ok;
}
int main(int argc,char**argv){
 if(argc==4 && string(argv[1])=="--studio") return study(argv[2],argv[3]);
 if(argc!=3)return 1;
 auto in=fopen(argv[1],"rb");if(!in)return 1;
 vector<float> heights(512*1536);
 read(in,heights.data(),heights.size());
 uint32_t batches;read(in,&batches,1);
 vector<Vertex> group[3];
 for(unsigned k=0;k<batches;k++){
  uint32_t tag,n,m;read(in,&tag,1);read(in,&n,1);read(in,&m,1);
  if(tag>2||n>3000000||m>12000000||m%3)return 1;
  vector<Vertex> v(n);vector<uint32_t> idx(m);
  read(in,v.data(),n);read(in,idx.data(),m);
  for(unsigned i=0;i<m;i+=3){
   const auto&a=v.at(idx[i]);const V b=v.at(idx[i+1]).p,c=v.at(idx[i+2]).p;
   if((a.tag>=17&&a.tag<=21)||a.tag==6||a.tag==25||a.tag==12||a.p.y>11)continue;
   faces.push_back({a.p,b-a.p,c-a.p,(a.p+b+c)*(1.f/3.f)});
  }
  if(tag)group[tag]=move(v);
 }
 fclose(in);
 if(faces.empty())return 1;
 split(0,faces.size());
 auto out=fopen(argv[2],"wb");if(!out)return 1;
 uint32_t header[]={0x35304c59,uint32_t(group[1].size()),uint32_t(group[2].size())};
 fwrite(header,4,3,out);
 for(int g=1;g<=2;g++){
  const auto&vs=group[g];
  vector<Byte> ao(vs.size(),255);
  #pragma omp parallel for schedule(dynamic,128)
  for(int i=0;i<(int)vs.size();i++){
   const auto&v=vs[i];int tag=int(v.tag+.1);
   if(tag!=3&&tag!=1&&tag!=2&&tag!=23)continue;
   if(tag!=3&&fabs(v.n.y)>.92f)continue;
   Byte q=shade(v.p+v.n*.005f,v.n,tag==3?40:16,false);
   ao[i]=tag==3?q:Byte(.50f*q+127.5f);
  }
  fwrite(ao.data(),1,ao.size(),out);
  fprintf(stderr,"Shaded %zu vertices\n",vs.size());
 }
 vector<Byte> light(heights.size());
 #pragma omp parallel for schedule(dynamic,128)
 for(int i=0;i<(int)heights.size();i++){
  float x=(i%512+.5f)*.1f-25.6f,z=(i/512+.5f)*.1f-76.8f;
  V p{x,heights[i]+.055f,z};
  light[i]=shade(p,{0,1,0},24,true);
 }
 fwrite(light.data(),1,light.size(),out);
 return fclose(out)!=0;
}
