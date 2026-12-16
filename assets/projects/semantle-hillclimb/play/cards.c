/* Freestanding WASM: fixed opportunistic three-rule card policy. */
typedef unsigned char u8;
typedef unsigned short u16;
enum { N=34808, V=300, R=12, S=8 };
static u8 packed[N*225], degree[N];
static u16 graph[N][R], starts[S], trace[N], order[N], human[N];
static float vectors[N][V], similarity[N];
static u8 seen[N], used[N], exhausted[N], opened[N];
static int target, hn;
unsigned int input_vectors(void){return (unsigned int)packed;}
unsigned int input_degree(void){return (unsigned int)degree;}
unsigned int input_graph(void){return (unsigned int)graph;}
unsigned int input_starts(void){return (unsigned int)starts;}
unsigned int output_trace(void){return (unsigned int)trace;}
unsigned int output_human(void){return (unsigned int)human;}
static float root(float x){return __builtin_sqrtf(x);}
static float dot(const float*a,const float*b,int n){float s=0;for(int k=0;k<n;k++)s+=a[k]*b[k];return s;}
/* Exact sum for int6 squares; normalized profile variance uses pairwise reduction. */
static float sum_sq(const float *v,int n){
 if(n<=8)return dot(v,v,n);
 int h=n/2;return sum_sq(v,h)+sum_sq(v+h,n-h);
}
static int signed6(int x){return x<32?x:x-64;}

int init(void){
 for(int i=0;i<N;i++){
  const u8 *p=packed+i*225;
  float *v=vectors[i];
  for(int j=0;j<V;j+=4,p+=3){
   int a=p[0],b=p[1],c=p[2];
   v[j]=signed6(a&63);v[j+1]=signed6((a>>6)|((b&15)<<2));
   v[j+2]=signed6((b>>4)|((c&3)<<4));v[j+3]=signed6(c>>2);
  }
  float vn=root(sum_sq(v,V));if(vn==0)return 0;
  for(int j=0;j<V;j++)v[j]/=vn;
 }
 return 1;
}
void new_game(int id){
 target=id;hn=0;
 for(int i=0;i<N;i++){used[i]=0;similarity[i]=dot(vectors[id],vectors[i],V);}
}
static int insert(u16*list,int n,int id){
 int lo=0,hi=n;
 while(lo<hi){int m=(lo+hi)/2;if(similarity[list[m]]>=similarity[id])lo=m+1;else hi=m;}
 for(int i=n;i>lo;i--)list[i]=list[i-1];list[lo]=id;return lo;
}
int human_guess(int id){if(!used[id]){used[id]=1;insert(human,hn++,id);}return hn;}

static int next_on_card(int id){
 if(id<0)return -1;
 for(int j=0;j<degree[id];j++){int neighbor=graph[id][j];if(!seen[neighbor])return neighbor;}
 return -1;
}
static int best_pending(int n){
 for(int k=0;k<n;k++){
  int i=order[k];
  if(exhausted[i])continue;
  if(opened[i]&&next_on_card(i)<0){exhausted[i]=1;continue;}
  return i;
 }
 return -1;
}
static void guess(int n,int id){trace[n]=id;seen[id]=1;insert(order,n,id);}
int solve(int start_count){
 if(start_count<1||start_count>S)return 0;
 for(int i=0;i<N;i++)seen[i]=exhausted[i]=opened[i]=0;
 int n=0,current=-1,cursor=0,page=0,page_end=0;
 for(int j=0;j<start_count;j++){
  int i=starts[j];guess(n++,i);if(i==target)return n;
 }
 while(n<N){
  int best=best_pending(n);
  if(best>=0 && best!=current){current=best;opened[best]=1;continue;}
  int i=next_on_card(current);
  if(i<0){
   current=-1;
   while(page<page_end && seen[page])page++;
   while(page==page_end && cursor<N){
    page=cursor;cursor+=12;if(cursor>N)cursor=N;page_end=cursor;
    while(page<page_end && seen[page])page++;
   }
   if(page==page_end)return 0;
   i=page;
  }
  guess(n++,i);if(i==target)return n;
 }
 return 0;
}

/* The human gets scores and global proximity; bot still gets only order. */
float get_similarity(int id) {
 if(id==target)return 1.0f;
 float s=similarity[id];
 return s>1.0f?1.0f:(s< -1.0f? -1.0f:s);
}
/* Public word-to-word association, rounded to the Pong clue book's
   five-point bins. This never reads the target or its score array. */
int association_bin(int a, int b) {
 if(a==b)return 20;
 double score=(double)dot(vectors[a],vectors[b],V)*20;
 if(score>=20)return 20;
 if(score<=-20)return -20;
 int lo=(int)score;
 if(score<lo)lo--;
 double remainder=score-lo;
 return lo+(remainder>0.5 || (remainder==0.5 && lo%2!=0));
}
int get_proximity(int id) {
 if(id==target)return 1000;
 int ahead=1; /* the answer occupies the first place even if floats tie */
 for(int i=0;i<N;i++) {
  if(i!=target && (similarity[i]>similarity[id] ||
     (similarity[i]==similarity[id] && i<id))) {
   if(++ahead>=1000)return 0;
  }
 }
 return 1000-ahead;
}
