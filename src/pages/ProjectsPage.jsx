import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import projectsData from '../data/projectsData.json';

const PROJECT_IMAGE_DIR = '/assets/images/projects';

// Defined at module level so React keeps the same component between renders
// (a component defined inside ProjectsPage remounts every image on each render).
// Uses resized copies from scripts/resize-project-images.sh; falls back to the
// original photo, then to a placeholder.
const ProjectImage = ({ project }) => {
  const [stage, setStage] = useState('web'); // 'web' -> 'original' -> 'error'
  const ref = project.imageRef;

  if (stage === 'error') {
    return (
      <div style={{
        width: '100%',
        height: '100%',
        background: 'linear-gradient(135deg, #873034 0%, #a04044 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'white',
        padding: '20px',
        textAlign: 'center'
      }}>
        <div style={{ fontSize: '14px', opacity: 0.9, marginBottom: '5px' }}>
          {project.title}
        </div>
      </div>
    );
  }

  const imgProps = stage === 'web'
    ? {
        src: `${PROJECT_IMAGE_DIR}/web/${ref}-800.jpg`,
        srcSet: `${PROJECT_IMAGE_DIR}/web/${ref}-800.jpg 800w, ${PROJECT_IMAGE_DIR}/web/${ref}-1600.jpg 1600w`,
        sizes: '(min-width: 1200px) 360px, (min-width: 992px) 455px, 100vw',
      }
    : { src: `${PROJECT_IMAGE_DIR}/${ref}.jpg` };

  return (
    <>
      <div
        className="project-img-blur"
        aria-hidden="true"
        style={{ backgroundImage: `url(${PROJECT_IMAGE_DIR}/web/${ref}-64.jpg)` }}
      />
      <img
      key={stage}
      {...imgProps}
      className="img-responsive project-img"
      alt={project.title}
      loading="lazy"
      decoding="async"
      width="800"
      height="600"
      onError={() => setStage(stage === 'web' ? 'original' : 'error')}
      />
    </>
  );
};

const ProjectModal = ({ project, onClose }) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  const details = [
    { icon: 'fa-user', label: 'Owner', value: project.client },
    { icon: 'fa-briefcase', label: 'Consultant', value: project.consultant },
    { icon: 'fa-building', label: 'Contractor', value: project.contractor },
    { icon: 'fa-map-marker', label: 'Location', value: project.location },
  ].filter(d => d.value);

  return createPortal(
    <div className="project-modal-backdrop" onClick={onClose}>
      <div
        className="project-modal"
        role="dialog"
        aria-modal="true"
        aria-label={project.title}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="project-modal-close" onClick={onClose} aria-label="Close">
          &times;
        </button>
        <div className="project-modal-image">
          {imgFailed ? (
            <div className="project-modal-noimage">{project.title}</div>
          ) : (
            <>
            <div
              className="project-img-blur"
              aria-hidden="true"
              style={{ backgroundImage: `url(${PROJECT_IMAGE_DIR}/web/${project.imageRef}-64.jpg)` }}
            />
            <img
              src={`${PROJECT_IMAGE_DIR}/web/${project.imageRef}-1600.jpg`}
              alt={project.title}
              onError={() => setImgFailed(true)}
            />
            </>
          )}
        </div>
        <div className="project-modal-info">
          <span className={`project-modal-status ${project.status.toLowerCase()}`}>{project.status}</span>
          <h3>{project.title}</h3>
          <ul>
            {details.map(d => (
              <li key={d.label}>
                <i className={`fa ${d.icon}`}></i>
                <div>
                  <small>{d.label}</small>
                  <span>{d.value}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>,
    document.body
  );
};

const ProjectsPage = () => {
  const [activeFilter, setActiveFilter] = useState('completed');
  const [selectedProject, setSelectedProject] = useState(null);
  const closeModal = useCallback(() => setSelectedProject(null), []);
  const [projects, setProjects] = useState([]);

  useEffect(() => {
    // Load projects from JSON and format them
    const formattedProjects = projectsData
      .filter(project => project.REFERNCE && project.PROJECT) // Filter out invalid entries
      .map((project, index) => {
        // Clean up the reference to match image filenames - remove ALL spaces
        let imageRef = project.REFERNCE.trim().replace(/\s+/g, '');
        
        return {
          id: index + 1,
          reference: project.REFERNCE,
          title: project.PROJECT,
          category: 'fire-safety',
          description: `Fire protection and safety system installation for ${project.OWNER}`,
          // Store both versions of reference for image matching
          imageRef: imageRef,
          imageRefWithSpace: project.REFERNCE.trim(),
          client: project.OWNER,
          consultant: project.CONSULTANT,
          contractor: project['CIVIL CONTRACTOR'],
          location: 'Umm Al Quwain, UAE',
          status: project.status || 'Completed'
        };
      });
    
    setProjects(formattedProjects);
  }, []);

  const categories = [
    { id: 'completed', label: 'Completed Projects' },
    { id: 'ongoing', label: 'Ongoing Projects' },
  ];

  const filteredProjects = projects.filter(project => project.status.toLowerCase() === activeFilter);

  const getStatusColor = (status) => {
    switch (status) {
      case 'Completed':
        return 'success';
      case 'In Progress':
        return 'warning';
      case 'Planning':
        return 'info';
      default:
        return 'secondary';
    }
  };

  return (
    <>
      <style>{`
        .project-card {
          backface-visibility: hidden;
          transform: translateZ(0);
        }
        .project-image {
          background: #2a2a2a;
        }
        .project-img-blur {
          position: absolute;
          inset: -24px;
          background-size: cover;
          background-position: center;
          filter: blur(16px) brightness(0.7) saturate(1.1);
          transform: scale(1.1);
          pointer-events: none;
        }
        .project-image .project-img {
          position: relative;
          width: 100%;
          height: 100%;
          object-fit: contain;
          display: block;
          transition: transform 0.5s ease;
        }
        .project-card:hover .project-image .project-img {
          transform: scale(1.04);
        }
        .project-image img,
        .project-modal-image img {
          filter: drop-shadow(0 4px 14px rgba(0, 0, 0, 0.35));
        }
        .project-card:hover {
          transform: translateY(-5px) translateZ(0);
          box-shadow: 0 12px 28px rgba(0,0,0,0.18) !important;
        }
        .project-overlay {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: flex-end;
          justify-content: center;
          padding: 16px;
          background: linear-gradient(to top, rgba(135, 48, 52, 0.85) 0%, rgba(135, 48, 52, 0) 55%);
          opacity: 0;
          transition: opacity 0.3s ease;
          pointer-events: none;
        }
        .project-overlay span {
          color: #fff;
          font-size: 13px;
          font-weight: 600;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          transform: translateY(8px);
          transition: transform 0.3s ease;
        }
        .project-card:hover .project-overlay,
        .project-card:focus-visible .project-overlay {
          opacity: 1;
        }
        .project-card:hover .project-overlay span,
        .project-card:focus-visible .project-overlay span {
          transform: translateY(0);
        }
        @media (prefers-reduced-motion: reduce) {
          .project-img, .project-overlay span { transition: none; }
          .project-card:hover .project-image .project-img { transform: none; }
        }
        .project-card:focus-visible {
          outline: 2px solid #873034;
          outline-offset: 2px;
        }
        .project-modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 10000;
          background: rgba(0, 0, 0, 0.8);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
          animation: projectModalFade 0.2s ease;
        }
        .project-modal {
          position: relative;
          background: #fff;
          border-radius: 8px;
          overflow: hidden;
          width: 100%;
          max-width: 1100px;
          max-height: calc(100vh - 32px);
          display: flex;
          box-shadow: 0 10px 40px rgba(0, 0, 0, 0.4);
        }
        .project-modal-image {
          position: relative;
          overflow: hidden;
          flex: 1 1 65%;
          background: #111;
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 300px;
        }
        .project-modal-image img {
          position: relative;
          width: 100%;
          height: 100%;
          max-height: calc(100vh - 32px);
          object-fit: contain;
          display: block;
        }
        .project-modal-noimage {
          position: relative;
          color: #fff;
          padding: 40px 20px;
          text-align: center;
        }
        .project-modal-info {
          flex: 0 0 35%;
          padding: 32px 28px;
          overflow-y: auto;
        }
        .project-modal-info h3 {
          font-size: 20px;
          line-height: 1.35;
          margin: 12px 0 20px;
          color: #222;
        }
        .project-modal-info ul {
          list-style: none;
          padding: 0;
          margin: 0;
        }
        .project-modal-info li {
          display: flex;
          gap: 12px;
          padding: 12px 0;
          border-top: 1px solid #eee;
        }
        .project-modal-info li i {
          color: #873034;
          width: 16px;
          margin-top: 3px;
          flex-shrink: 0;
          text-align: center;
        }
        .project-modal-info li small {
          display: block;
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: #888;
        }
        .project-modal-info li span {
          font-size: 14px;
          color: #333;
          overflow-wrap: anywhere;
        }
        .project-modal-status {
          display: inline-block;
          padding: 4px 10px;
          border-radius: 12px;
          font-size: 12px;
          font-weight: 600;
          color: #fff;
          background: #6c757d;
        }
        .project-modal-status.completed { background: #28a745; }
        .project-modal-status.ongoing { background: #e0a800; }
        .project-modal-close {
          position: absolute;
          top: 10px;
          right: 12px;
          z-index: 1;
          width: 36px;
          height: 36px;
          border: none;
          border-radius: 50%;
          background: rgba(0, 0, 0, 0.55);
          color: #fff;
          font-size: 24px;
          line-height: 36px;
          padding: 0;
          cursor: pointer;
        }
        .project-modal-close:hover { background: #873034; }
        @keyframes projectModalFade { from { opacity: 0; } to { opacity: 1; } }
        @media (max-width: 767px) {
          .project-modal {
            flex-direction: column;
            overflow-y: auto;
          }
          .project-modal-image {
            flex: none;
            min-height: 0;
          }
          .project-modal-image img {
            height: auto;
            max-height: 55vh;
          }
          .project-modal-info {
            flex: none;
            overflow: visible;
            padding: 20px 16px 24px;
          }
        }
        .projects-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 30px;
          margin-bottom: 40px;
        }
        @media (min-width: 600px) {
          .projects-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        @media (min-width: 1200px) {
          .projects-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        }
        .projects-grid-item {
          display: flex;
          min-width: 0;
        }
        .projects-grid-item > .project-card {
          width: 100%;
          background: #fff;
        }
      `}</style>
      {/* Hero Section */}
      <section className="subheader">
        <div className="container">
          <div className="row">
            <div className="col-md-12">
              <h1>Our Projects</h1>
              <ul className="crumb">
                <li><Link to="/">Home</Link></li>
                <li className="sep"></li>
                <li>Projects</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Projects Content */}
      <section>
        <div className="container">
          <div className="row">
            <div className="col-md-6 col-md-offset-3 text-center wow fadeInUp">
              <h1>Portfolio of Excellence</h1>
              <div className="separator">
                <span><i className="fa fa-circle"></i></span>
              </div>
              <p className="lead">
                Explore our diverse portfolio of completed and ongoing projects 
                across various engineering disciplines and sectors.
              </p>
              <div className="spacer-single"></div>
            </div>
          </div>

          {/* Filter Navigation */}
          <div className="row">
            <div className="col-md-12">
              <div className="project-filter text-center mb40">
                {categories.map(category => (
                  <button
                    key={category.id}
                    className={`filter-btn ${activeFilter === category.id ? 'active' : ''}`}
                    onClick={() => setActiveFilter(category.id)}
                  >
                    {category.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Projects Grid */}
          <div className="projects-grid">
            {filteredProjects.map((project, index) => (
              <div key={project.id} className="projects-grid-item wow fadeInUp" data-wow-delay={`.${(index + 1) * 1}s`}>
                <div
                  className="project-card"
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedProject(project)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedProject(project);
                    }
                  }}
                  style={{
                  cursor: 'pointer',
                  height: '100%', 
                  display: 'flex', 
                  flexDirection: 'column',
                  border: '1px solid #e0e0e0',
                  borderRadius: '8px',
                  overflow: 'hidden',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                  transition: 'transform 0.3s ease, box-shadow 0.3s ease'
                }}>
                  <div className="project-image" style={{ position: 'relative', height: '250px', overflow: 'hidden' }}>
                    <ProjectImage project={project} />
                    <div className="project-overlay" aria-hidden="true">
                      <span>View details <i className="fa fa-arrow-right"></i></span>
                    </div>
                  </div>
                  <div className="project-info" style={{ 
                    padding: '20px', 
                    flex: 1, 
                    display: 'flex', 
                    flexDirection: 'column' 
                  }}>
                    <div className="project-category" style={{ marginBottom: '15px' }}>
                      <span className={`badge badge-${getStatusColor(project.status)} float-right`} style={{ padding: '5px 10px' }}>
                        {project.status}
                      </span>
                    </div>
                    <h4 style={{ 
                      fontSize: '16px',
                      lineHeight: '24px',
                      marginBottom: '15px',
                      height: '48px',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}>
                      {project.title}
                    </h4>
                    <div className="project-meta" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div className="meta-item" style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', minHeight: '20px' }}>
                        <i className="fa fa-user" style={{ marginTop: '2px', flexShrink: 0, width: '14px' }}></i>
                        <span style={{ 
                          fontSize: '12px', 
                          lineHeight: '1.4',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          display: '-webkit-box',
                          WebkitLineClamp: 1,
                          WebkitBoxOrient: 'vertical'
                        }}>{project.client}</span>
                      </div>
                      {project.consultant && (
                        <div className="meta-item" style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', minHeight: '20px' }}>
                          <i className="fa fa-briefcase" style={{ marginTop: '2px', flexShrink: 0, width: '14px' }}></i>
                          <span style={{ 
                            fontSize: '12px', 
                            lineHeight: '1.4',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            display: '-webkit-box',
                            WebkitLineClamp: 1,
                            WebkitBoxOrient: 'vertical'
                          }}>Consultant: {project.consultant}</span>
                        </div>
                      )}
                      {project.contractor && (
                        <div className="meta-item" style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', minHeight: '20px' }}>
                          <i className="fa fa-building" style={{ marginTop: '2px', flexShrink: 0, width: '14px' }}></i>
                          <span style={{ 
                            fontSize: '12px', 
                            lineHeight: '1.4',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            display: '-webkit-box',
                            WebkitLineClamp: 1,
                            WebkitBoxOrient: 'vertical'
                          }}>Contractor: {project.contractor}</span>
                        </div>
                      )}
                      <div className="meta-item" style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', minHeight: '20px' }}>
                        <i className="fa fa-map-marker" style={{ marginTop: '2px', flexShrink: 0, width: '14px' }}></i>
                        <span style={{ 
                          fontSize: '12px', 
                          lineHeight: '1.4',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          display: '-webkit-box',
                          WebkitLineClamp: 1,
                          WebkitBoxOrient: 'vertical'
                        }}>{project.location}</span>
                      </div>
                      <div className="meta-item" style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', minHeight: '20px' }}>
                        <i className="fa fa-check-circle" style={{ marginTop: '2px', flexShrink: 0, width: '14px' }}></i>
                        <span style={{ 
                          fontSize: '12px', 
                          lineHeight: '1.4',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          display: '-webkit-box',
                          WebkitLineClamp: 1,
                          WebkitBoxOrient: 'vertical',
                          fontWeight: '600',
                          color: project.status === 'Completed' ? '#28a745' : project.status === 'On Going' ? '#ffc107' : '#6c757d'
                        }}>Status: {project.status}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {filteredProjects.length === 0 && (
            <div className="row">
              <div className="col-md-12 text-center">
                <p>No projects found in this category.</p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Statistics Section */}
      {/* <section className="bg-color text-light">
        <div className="container">
          <div className="row">
            <div className="col-md-3 text-center wow fadeInUp" data-wow-delay=".0s">
              <div className="de_count">
                <h3 className="timer" data-to={projects.length} data-speed="2500">{projects.length}</h3>
                <span>Total Projects</span>
              </div>
            </div>
            <div className="col-md-3 text-center wow fadeInUp" data-wow-delay=".2s">
              <div className="de_count">
                <h3 className="timer" data-to={projects.length} data-speed="2500">{projects.length}</h3>
                <span>Completed Projects</span>
              </div>
            </div>
            <div className="col-md-3 text-center wow fadeInUp" data-wow-delay=".4s">
              <div className="de_count">
                <h3 className="timer" data-to="100" data-speed="2500">100</h3>
                <span>Client Satisfaction %</span>
              </div>
            </div>
            <div className="col-md-3 text-center wow fadeInUp" data-wow-delay=".6s">
              <div className="de_count">
                <h3 className="timer" data-to="10" data-speed="2500">10</h3>
                <span>Years Experience</span>
              </div>
            </div>
          </div>
        </div>
      </section> */}

      {/* CTA Section */}
      <section className="call-to-action text-light" data-stellar-background-ratio=".2">
        <div className="container">
          <div className="row">
            <div className="col-md-8 wow fadeInLeft" data-wow-delay=".2s">
              <h2 style={{ color: '#873034' }}>Ready to Secure Your Property?</h2>
              <p style={{ color: '#666' }}>
                Contact us today to discuss your fire protection and safety needs. 
                Our Civil Defence approved team is ready to help secure your property.
              </p>
            </div>
            <div className="col-md-4 text-right wow fadeInRight" data-wow-delay=".4s">
              <Link to="/contact" className="btn-line">
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </section>

      {selectedProject && (
        <ProjectModal project={selectedProject} onClose={closeModal} />
      )}
    </>
  );
};

export default ProjectsPage;
