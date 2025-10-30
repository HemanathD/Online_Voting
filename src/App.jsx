import React, { useEffect, useState } from 'react';


const allowedDomains = [
  'edu', 
  'ac.in', 
  'edu.in',  // Add this for Indian educational domains
  'college', 
  'school', 
  'corporate.com',
  'jnn.edu.in'  // Add your specific domain
];

function secureRoomCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let s = '';
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

// Mock data storage
let mockRooms = [];
let mockUsers = [];

export default function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState('login');
  const [currentRoom, setCurrentRoom] = useState(null);
  const [joinCode, setJoinCode] = useState('');

  // Mock authentication - FIXED VERSION
  async function signIn() {
    const mockUser = {
      uid: 'user-' + Date.now(),
      displayName: 'Demo User',
      email: 'mhemavathi49@jnn.edu.in'
    };
    
    const domain = (mockUser.email || '').split('@')[1] || '';
    const ok = allowedDomains.some(d => 
      domain === d ||
      domain.endsWith('.' + d) ||
      domain.includes(d)
    );
    
    if (!ok) {
      alert(`Please sign in with an educational or corporate email. Domain: ${domain}`);
      return;
    }
    
    setUser(mockUser);
    setPage('role');
    mockUsers.push(mockUser);
    console.log('Login successful for:', mockUser.email);
  }

  function signOutLocal() {
    setUser(null);
    setPage('login');
    setCurrentRoom(null);
  }

  async function createRoom(data) {
    const roomId = 'room-' + Date.now();
    const room = {
      ...data,
      id: roomId,
      code: secureRoomCode(),
      adminUid: user.uid,
      participants: {},
      createdAt: new Date(),
      status: 'open'
    };
    
    mockRooms.push(room);
    setCurrentRoom(room);
    setPage('room');
  }

  // ... rest of your functions remain the same
  async function joinRoomByCode(codeOrId) {
    let room = mockRooms.find(r => r.id === codeOrId);
    
    if (!room) {
      room = mockRooms.find(r => r.code === codeOrId);
    }
    
    if (!room) {
      alert('Room not found');
      return;
    }
    
    if (Object.keys(room.participants || {}).length >= room.participantLimit) {
      alert('Room full');
      return;
    }
    
    room.participants = room.participants || {};
    room.participants[user.uid] = { voted: false, name: user.displayName };
    
    setCurrentRoom(room);
    setPage('room');
  }

  async function regenerateCode() {
    if (!currentRoom || currentRoom.adminUid !== user.uid) {
      alert('Only admin can regenerate code');
      return;
    }
    
    const room = mockRooms.find(r => r.id === currentRoom.id);
    if (room) {
      room.code = secureRoomCode();
      setCurrentRoom({...room});
    }
  }

  async function castVote(i) {
    const room = mockRooms.find(r => r.id === currentRoom.id);
    if (!room) return;
    
    if (room.participants[user.uid]?.voted) {
      alert('You already voted');
      return;
    }
    
    room.candidates[i].votes = (room.candidates[i].votes || 0) + 1;
    room.participants[user.uid] = { ...room.participants[user.uid], voted: true };
    
    setCurrentRoom({...room});
    
    const allVoted = Object.values(room.participants).every(p => p.voted);
    if (allVoted) {
      finalizeAndAnnounce(room.id);
    }
  }

  async function finalizeAndAnnounce(roomId) {
    const room = mockRooms.find(r => r.id === roomId);
    if (!room) return;
    
    const winner = room.candidates.reduce((a, b) => 
      (a.votes || 0) >= (b.votes || 0) ? a : b, 
      { votes: -1 }
    );
    
    room.status = 'finished';
    room.winner = winner;
    
    setCurrentRoom({...room});
    alert(`Winner: ${winner.name} (${winner.votes} votes)`);
  }

  async function uploadCandidateImage(file) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        resolve(e.target.result);
      };
      reader.readAsDataURL(file);
    });
  }

  // ... rest of your JSX code remains the same
  if (!user)
    return (
      <div className="flex items-center justify-center min-h-screen bg-blue-50">
        <div className="p-8 bg-white rounded-2xl shadow-lg max-w-md w-full text-center">
          <div className="mx-auto mb-4 w-20 h-20 bg-blue-600 rounded-full flex items-center justify-center text-white text-2xl font-bold">
            VP
          </div>
          <h1 className="text-3xl font-bold text-blue-700">Dynamic Poll</h1>
          <p className="text-gray-500 mt-2">Demo Mode - Frontend Only</p>
          <button onClick={signIn} className="mt-6 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg">
            Sign in (Demo)
          </button>
        </div>
      </div>
    );

  // ... rest of your component JSX

  if (page === 'role')
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
        <div className="p-8 bg-white rounded-2xl shadow-lg max-w-md w-full text-center">
          <h2 className="text-2xl font-bold mb-2">Welcome, {user.displayName}</h2>
          <p className="text-gray-600 mb-6">Choose your role</p>
          <div className="space-y-4">
            <button 
              onClick={() => { setPage('create'); }} 
              className="w-full bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium"
            >
              Create Poll (Admin)
            </button>
            <button 
              onClick={() => { setPage('join'); }} 
              className="w-full border-2 border-blue-600 text-blue-600 hover:bg-blue-50 px-6 py-3 rounded-lg font-medium"
            >
              Join Poll (Participant)
            </button>
          </div>
          <button onClick={signOutLocal} className="text-gray-500 mt-6 hover:text-gray-700">Sign out</button>
        </div>
      </div>
    );

  if (page === 'create')
    return <CreateRoomForm onCreate={createRoom} uploadImage={uploadCandidateImage} onCancel={() => setPage('role')} />;

  if (page === 'join')
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
        <div className="p-8 bg-white rounded-2xl shadow-lg max-w-md w-full">
          <h3 className="text-2xl font-bold mb-6 text-center">Join Poll Room</h3>
          <input 
            value={joinCode} 
            onChange={e => setJoinCode(e.target.value)} 
            className="border border-gray-300 p-3 mb-4 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Enter Room Code" 
          />
          <div className="flex space-x-3">
            <button 
              onClick={() => joinRoomByCode(joinCode)} 
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-lg font-medium"
            >
              Join Room
            </button>
            <button 
              onClick={() => setPage('role')} 
              className="flex-1 border border-gray-300 hover:bg-gray-50 px-4 py-3 rounded-lg font-medium"
            >
              Back
            </button>
          </div>
        </div>
      </div>
    );

  if (page === 'room' && currentRoom)
    return (
      <RoomView 
        room={currentRoom} 
        user={user} 
        isAdmin={currentRoom.adminUid === user.uid} 
        castVote={castVote} 
        regenerateCode={regenerateCode} 
        finalize={finalizeAndAnnounce} 
      />
    );

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading...</p>
      </div>
    </div>
  );


function CreateRoomForm({ onCreate, uploadImage, onCancel }) {
  const [title, setTitle] = useState('');
  const [participantLimit, setParticipantLimit] = useState(30);
  const [candidates, setCandidates] = useState([
    { name: '', photoUrl: '' }, 
    { name: '', photoUrl: '' }
  ]);

  async function handleFile(i, file) {
    const url = await uploadImage(file);
    const copy = [...candidates];
    copy[i].photoUrl = url;
    setCandidates(copy);
  }

  async function submit() {
    if (!title.trim()) {
      alert('Please enter a poll title');
      return;
    }
    
    if (candidates.some(c => !c.name.trim())) {
      alert('Each candidate must have a name.');
      return;
    }
    
    if (candidates.length < 2) {
      alert('Please add at least 2 candidates');
      return;
    }
    
    await onCreate({ 
      title, 
      participantLimit, 
      candidates: candidates.map(c => ({ ...c, votes: 0 })) 
    });
  }

  function removeCandidate(index) {
    if (candidates.length > 2) {
      const newCandidates = candidates.filter((_, i) => i !== index);
      setCandidates(newCandidates);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-lg p-6">
        <h2 className="text-3xl font-bold mb-6 text-center">Create New Poll</h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Poll Title</label>
            <input 
              className="border border-gray-300 w-full p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter poll title" 
              value={title} 
              onChange={e => setTitle(e.target.value)} 
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Participant Limit</label>
            <input 
              type="number" 
              className="border border-gray-300 w-full p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={participantLimit} 
              onChange={e => setParticipantLimit(Number(e.target.value))} 
              min="2"
              max="100"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">Candidates</label>
            {candidates.map((candidate, i) => (
              <div key={i} className="border border-gray-200 rounded-lg p-4 mb-3 bg-gray-50">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-medium text-gray-700">Candidate {i + 1}</h4>
                  {candidates.length > 2 && (
                    <button 
                      onClick={() => removeCandidate(i)}
                      className="text-red-500 hover:text-red-700 text-sm"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <input 
                  className="border border-gray-300 w-full p-2 rounded mb-2 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="Candidate name" 
                  value={candidate.name} 
                  onChange={e => { 
                    const copy = [...candidates]; 
                    copy[i].name = e.target.value; 
                    setCandidates(copy); 
                  }} 
                />
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={e => e.target.files?.[0] && handleFile(i, e.target.files[0])}
                  className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />
                {candidate.photoUrl && (
                  <div className="mt-2">
                    <img src={candidate.photoUrl} alt="Preview" className="w-16 h-16 object-cover rounded" />
                  </div>
                )}
              </div>
            ))}
          </div>
          
          <button 
            onClick={() => setCandidates([...candidates, { name: '', photoUrl: '' }])} 
            className="w-full border-2 border-dashed border-gray-300 rounded-lg p-4 text-gray-500 hover:border-blue-500 hover:text-blue-500 transition-colors"
          >
            + Add Another Candidate
          </button>
        </div>
        
        <div className="flex space-x-3 mt-6">
          <button 
            onClick={submit} 
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium"
          >
            Create Poll
          </button>
          <button 
            onClick={onCancel} 
            className="flex-1 border border-gray-300 hover:bg-gray-50 px-6 py-3 rounded-lg font-medium"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

function RoomView({ room, user, isAdmin, castVote, regenerateCode, finalize }) {
  const hasVoted = room.participants?.[user.uid]?.voted;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-3xl font-bold text-gray-800">{room.title}</h2>
              <p className="text-gray-600 mt-2">
                Room Code: <strong className="text-blue-600">{room.code}</strong>
              </p>
              <p className="text-gray-600">
                Participants: {Object.keys(room.participants || {}).length} / {room.participantLimit}
              </p>
            </div>
            {isAdmin && (
              <div className="flex space-x-2">
                <button 
                  onClick={regenerateCode}
                  className="bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-2 rounded-lg font-medium"
                >
                  New Code
                </button>
                <button 
                  onClick={() => finalize(room.id)}
                  className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium"
                >
                  End Poll
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {room.candidates.map((candidate, i) => (
            <div key={i} className="bg-white rounded-2xl shadow-lg p-6 text-center hover:shadow-xl transition-shadow">
              <img 
                src={candidate.photoUrl || `https://via.placeholder.com/150/3B82F6/FFFFFF?text=${encodeURIComponent(candidate.name.charAt(0))}`} 
                alt={candidate.name} 
                className="mx-auto mb-4 rounded-full w-24 h-24 object-cover border-4 border-blue-100"
              />
              <h3 className="text-xl font-semibold text-gray-800 mb-2">{candidate.name}</h3>
              <p className="text-gray-600 mb-4">Votes: {candidate.votes || 0}</p>
              
              {!isAdmin && !hasVoted && (
                <button 
                  onClick={() => castVote(i)}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg font-medium transition-colors"
                >
                  Vote for {candidate.name}
                </button>
              )}
              
              {!isAdmin && hasVoted && (
                <div className="w-full bg-gray-100 text-gray-500 py-2 px-4 rounded-lg font-medium">
                  Voted
                </div>
              )}
            </div>
          ))}
        </div>

        {room.status === 'finished' && room.winner && (
          <div className="mt-8 bg-gradient-to-r from-green-500 to-emerald-600 rounded-2xl p-6 text-center text-white">
            <div className="text-4xl mb-4">🎉</div>
            <h3 className="text-2xl font-bold mb-2">Poll Completed!</h3>
            <p className="text-xl">
              Winner: <strong>{room.winner.name}</strong> with {room.winner.votes} votes
            </p>
          </div>
        )}

        {hasVoted && room.status !== 'finished' && (
          <div className="mt-6 bg-blue-100 border border-blue-300 rounded-lg p-4 text-center">
            <p className="text-blue-700 font-medium">✅ You have cast your vote!</p>
            <p className="text-blue-600 text-sm">Waiting for other participants...</p>
          </div>
        )}
      </div>
    </div>
  );
}
}