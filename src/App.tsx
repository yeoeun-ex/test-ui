import "./index.css";

function App() {
  return (
    <div className="flex items-center justify-center">
      <div className="flex flex-col items-start gap-2">
        <div className="w-13.75 h-10 rounded-[3px] bg-slate-900" />
        <div className="flex flex-col items-start">
          <span className="text-[#000] font-['Inter'] text-xs font-medium leading-[1.33333]">
            900
          </span>
          <span className="text-slate-400 font-['Inter'] text-xs font-medium leading-[1.33333]">
            #0f172a
          </span>
        </div>
      </div>
    </div>
  );
}

export default App;
