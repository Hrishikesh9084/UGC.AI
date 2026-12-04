import { Routes, Route, useLocation } from "react-router-dom";
import LenisScroll from "./components/lenis";
import { Navbar } from "./components/navbar";
import { Footer } from "./components/footer";
import Home from "./pages/Home";
import Generator from "./pages/Generator";
import MyGenerations from "./pages/MyGenerations";
import Community from "./pages/Community";
import Reels from "./pages/Reels";
import Loading from "./pages/Loading";
import Result from "./pages/Result";
import Plans from "./pages/Plans";
import SharedProject from "./pages/SharedProject";
import CreatorProfile from "./pages/CreatorProfile";
import Collections from "./pages/Collections";
import { Toaster } from "react-hot-toast";
// import userInputDialog from './components/VoiceAgent';
import VoiceAgent from "./components/VoiceAgent";
import { PrivacyPolicy } from "./pages/PrivacyPolicy";
import AdminUsers from "./pages/AdminUsers";
import Settings from "./pages/Settings";
// import BlobCursor from "./components/BlobCursor";

export default function App() {
    const { pathname } = useLocation();
    const isReelsPage = pathname === "/reels";

    return (
        <>
            <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', pointerEvents: 'none', zIndex: 50 }}>
                {/* <BlobCursor
                    blobType="circle"
                    fillColor="#5227FF"
                    trailCount={3}
                    sizes={[60, 125, 75]}
                    innerSizes={[20, 35, 25]}
                    innerColor="rgba(255,255,255,0.8)"
                    opacities={[0.6, 0.6, 0.6]}
                    shadowColor="rgba(0,0,0,0.75)"
                    shadowBlur={5}
                    shadowOffsetX={10}
                    shadowOffsetY={10}
                    filterStdDeviation={30}
                    useFilter={true}
                    fastDuration={0.1}
                    slowDuration={0.5}
                    zIndex={100}
                /> */}
            </div>
            <Toaster toastOptions={{ style: { background: '#333', color: '#fff' } }} />
            <Navbar />
            {!isReelsPage && <LenisScroll />}
            <main className={isReelsPage
                ? "h-[calc(100dvh-4rem)] overflow-hidden"
                : "mx-4 border-x border-gray-800 md:mx-16 lg:mx-24 xl:mx-32"
            }>
                <Routes>
                    <Route path='/' element={<Home />} />
                    <Route path='/generate' element={<Generator />} />
                    <Route path='/tools' element={<VoiceAgent />} />
                    <Route path='/result/:projectId' element={<Result />} />
                    <Route path='/my-generation' element={<MyGenerations />} />
                    <Route path='/community' element={<Community />} />
                    <Route path='/reels' element={<Reels />} />
                    <Route path='/creator/:userId' element={<CreatorProfile />} />
                    <Route path='/admin' element={<AdminUsers />} />
                    <Route path='/collections' element={<Collections />} />
                    <Route path='/share/:projectId' element={<SharedProject />} />
                    <Route path='/plans' element={<Plans />} />
                    <Route path='/settings' element={<Settings />} />
                    <Route path='/loading' element={<Loading />} />
                    <Route path='/privacy-policy' element={<PrivacyPolicy />} />
                </Routes>
            </main>
            {!isReelsPage && <Footer />}
        </>
    )
}