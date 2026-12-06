import React from 'react';
import { FileText, Image, Music, Video, Folder } from 'lucide-react';

const files = [
  { name: '项目文档.pdf', icon: <FileText className="text-gray-500" size={40} />, type: 'PDF 文档' },
  { name: '假期照片', icon: <Folder className="text-blue-400" size={40} />, type: '文件夹' },
  { name: '演示文稿.key', icon: <FileText className="text-blue-500" size={40} />, type: 'Keynote' },
  { name: '财务报表.xlsx', icon: <FileText className="text-green-500" size={40} />, type: 'Excel' },
  { name: '设计稿.png', icon: <Image className="text-purple-500" size={40} />, type: 'PNG 图像' },
  { name: '背景音乐.mp3', icon: <Music className="text-red-400" size={40} />, type: 'MP3 音频' },
  { name: '家庭影片.mov', icon: <Video className="text-blue-300" size={40} />, type: 'MOV 视频' },
  { name: '系统日志.log', icon: <FileText className="text-gray-400" size={40} />, type: '纯文本' },
];

const Finder: React.FC = () => {
  return (
    <div className="flex h-full bg-white text-gray-800">
      {/* Sidebar */}
      <div className="w-48 bg-gray-100/80 backdrop-blur border-r border-gray-200 p-3 space-y-1 text-sm font-medium hidden sm:block">
        <div className="text-xs text-gray-400 font-semibold mb-2 px-2">个人收藏</div>
        <div className="px-2 py-1.5 bg-gray-300/50 rounded-md text-gray-800 cursor-pointer">最近使用</div>
        <div className="px-2 py-1.5 hover:bg-gray-200/50 rounded-md cursor-pointer">应用程序</div>
        <div className="px-2 py-1.5 hover:bg-gray-200/50 rounded-md cursor-pointer">桌面</div>
        <div className="px-2 py-1.5 hover:bg-gray-200/50 rounded-md cursor-pointer">文档</div>
        <div className="px-2 py-1.5 hover:bg-gray-200/50 rounded-md cursor-pointer">下载</div>
        <div className="mt-4 text-xs text-gray-400 font-semibold mb-2 px-2">iCloud</div>
        <div className="px-2 py-1.5 hover:bg-gray-200/50 rounded-md cursor-pointer">iCloud 云盘</div>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col">
         <div className="h-10 border-b border-gray-200 flex items-center px-4 bg-white/80 backdrop-blur">
            <span className="text-sm font-medium text-gray-500">最近使用</span>
         </div>
         <div className="flex-1 overflow-auto p-6">
            <div className="grid grid-cols-3 md:grid-cols-4 gap-6">
                {files.map((file, index) => (
                    <div key={index} className="flex flex-col items-center group cursor-pointer">
                        <div className="w-16 h-16 flex items-center justify-center bg-gray-50/50 rounded-lg group-hover:bg-blue-100/50 transition-colors border border-transparent group-hover:border-blue-200">
                            {file.icon}
                        </div>
                        <span className="mt-2 text-xs text-center w-full truncate px-1 rounded group-hover:bg-blue-600 group-hover:text-white transition-colors">{file.name}</span>
                        <span className="text-[10px] text-gray-400 mt-0.5">{file.type}</span>
                    </div>
                ))}
            </div>
         </div>
      </div>
    </div>
  );
};

export default Finder;
